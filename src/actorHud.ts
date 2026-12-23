import { bosses } from './bosses'
import { clamp, clearLine } from './collision'
import type { Fixture } from './campaign'
import type { District } from './district'
import { people, type Person } from './people'
import { guardCapacity, maxHealth } from './player'
import { shieldCapacity } from './enemies'
import type { View } from './render'

export type EnemyBars = 'contextual' | 'always' | 'off'
export interface ScreenPoint { x: number; y: number }
const point = (): ScreenPoint => ({ x: 0, y: 0 })

export class HealthMotion {
  current = 0
  trailing = 0
  private limit = 0
  private delay = 0

  reset() { this.limit = 0 }

  update(value: number, maximum: number, dt: number) {
    const current = clamp(value, 0, maximum)
    const damaged = this.limit === maximum && current < this.current
    if (this.limit !== maximum || current > this.current || current === 0) {
      this.limit = maximum
      this.trailing = current
      this.delay = 0
    } else if (damaged) {
      this.delay = .24
    } else {
      const previous = this.delay
      this.delay = Math.max(0, this.delay - dt)
      this.trailing = Math.max(current, this.trailing - Math.max(0, dt - previous) * maximum * 1.35)
    }
    this.current = current
    return damaged
  }
}

class Meter {
  readonly motion = new HealthMotion()
  private readonly caption = document.createElement('span')
  private readonly numbers = document.createElement('span')
  private readonly current = document.createElement('i')
  private readonly trailing = document.createElement('i')
  private readonly track = document.createElement('div')
  private last = ''
  private previousFill = -1
  private previousTrail = -1

  constructor(readonly node: HTMLElement, label = '') {
    const row = document.createElement('div')
    row.className = 'vital-text'
    this.caption.textContent = label
    row.append(this.caption, this.numbers)
    this.track.className = 'vital-track'
    this.track.setAttribute('role', 'meter')
    this.track.setAttribute('aria-valuemin', '0')
    this.track.setAttribute('aria-label', label ? label + ' health' : 'Enemy health')
    this.current.className = 'vital-fill'
    this.trailing.className = 'vital-lost'
    this.track.append(this.trailing, this.current)
    node.append(row, this.track)
  }

  name(label: string) {
    if (this.caption.textContent === label) return
    this.caption.textContent = label
    this.track.setAttribute('aria-label', label + ' health')
  }

  reset() { this.motion.reset() }

  update(health: number, maximum: number, dt: number) {
    const damaged = this.motion.update(health, maximum, dt)
    const { current, trailing } = this.motion
    const text = current + ' / ' + maximum
    if (text !== this.last) {
      this.numbers.textContent = text
      this.track.setAttribute('aria-valuenow', String(current))
      this.track.setAttribute('aria-valuemax', String(maximum))
      this.last = text
    }
    const fill = current / maximum
    const lost = trailing / maximum
    if (fill !== this.previousFill) {
      this.current.style.transform = 'scaleX(' + fill + ')'
      this.previousFill = fill
    }
    if (lost !== this.previousTrail) {
      this.trailing.style.transform = 'scaleX(' + lost + ')'
      this.previousTrail = lost
    }
    return damaged
  }
}

interface EnemyTag {
  meter: Meter
  guard: HTMLElement
  screen: ScreenPoint
  grace: number
  entity?: District['enemies'][number]
}
interface PersonTag {
  node: HTMLElement
  screen: ScreenPoint
  fixture: Fixture & { person: Person }
}

export class ActorHud {
  private readonly player: Meter
  private readonly captain: Meter
  private readonly guardFill: HTMLElement
  private readonly guard: HTMLElement
  private readonly overlay: HTMLElement
  private readonly playerScreen = point()
  private readonly personTags: PersonTag[] = []
  private readonly enemyTags: EnemyTag[] = []
  private readonly occupied: { x: number; y: number; half: number }[] = []
  private lastPosture = -1
  private activeCaptain: EnemyTag | undefined

  constructor(hud: HTMLElement) {
    this.player = new Meter(hud.querySelector<HTMLElement>('.player-vitals')!, 'Miloš')
    this.captain = new Meter(hud.querySelector<HTMLElement>('.captain-vitals')!)
    this.guard = hud.querySelector<HTMLElement>('.posture')!
    this.guard.setAttribute('aria-valuemax', String(guardCapacity))
    this.guardFill = this.guard.querySelector<HTMLElement>('i')!
    this.overlay = hud.querySelector<HTMLElement>('.actor-labels')!
  }

  reset(world: District) {
    this.player.reset()
    this.hideCaptain()
    this.personTags.length = 0
    this.enemyTags.length = 0
    this.overlay.replaceChildren()
    for (const fixture of world.conversations()) {
      if (!fixture.person) continue
      const node = document.createElement('div')
      node.className = 'actor-tag person-tag'
      node.dataset.person = fixture.id
      const bubble = document.createElement('i')
      bubble.className = 'conversation-mark'
      bubble.setAttribute('aria-hidden', 'true')
      const name = document.createElement('span')
      name.textContent = people[fixture.person].name
      node.append(bubble, name)
      node.hidden = true
      this.overlay.append(node)
      this.personTags.push({ node, fixture: fixture as PersonTag['fixture'], screen: point() })
    }
    for (const [index, enemy] of world.enemies.entries()) {
      const node = document.createElement('div')
      node.className = 'actor-tag enemy-vitals'
      node.dataset.enemy = world.index + ':' + index
      const meter = new Meter(node)
      const guard = document.createElement('i')
      guard.className = 'enemy-guard'
      guard.hidden = true
      node.append(guard)
      meter.update(enemy.health, enemy.maxHealth, 0)
      node.hidden = true
      this.overlay.append(node)
      this.enemyTags.push({ meter, guard, screen: point(), grace: 0, entity: enemy })
    }
  }

  update(world: District, view: View, dt: number, playing: boolean, bars: EnemyBars, playerPosition: ScreenPoint) {
    const p = world.player
    this.player.update(p.health, maxHealth, dt)
    this.guard.hidden = p.health <= 0 || p.posture < .04
    if (p.posture !== this.lastPosture) {
      this.lastPosture = p.posture
      this.guardFill.style.transform = 'scaleX(' + clamp(p.posture / guardCapacity, 0, 1) + ')'
      this.guard.setAttribute('aria-valuenow', p.posture.toFixed(2))
    }

    if (!playing || p.health <= 0) {
      this.personTags.forEach(tag => { tag.node.hidden = true })
      this.enemyTags.forEach(tag => { tag.meter.node.hidden = true })
      if (p.health <= 0) this.hideCaptain()
      else this.captain.node.hidden = true
      return
    }
    const { width, height } = view.viewport
    const preferred = world.target()
    const playerVisible = view.project(playerPosition.x, playerPosition.y + 2.26, .28, this.playerScreen)
    this.occupied.length = 0
    if (playerVisible) this.occupied.push({ ...this.playerScreen, half: 32 })
    let captain: EnemyTag | undefined
    // The chosen interlocutor gets first claim on label space.
    const preferredTag = this.personTags.find(tag => tag.fixture.id === preferred?.id)
    if (preferredTag) this.person(preferredTag, world, view, width, height, true)
    this.personTags.forEach(tag => {
      if (tag !== preferredTag) this.person(tag, world, view, width, height, false)
    })
    this.enemyTags.forEach((tag, i) => {
      const enemy = world.enemies[i]
      if (tag.entity !== enemy) {
        if (this.activeCaptain === tag) this.hideCaptain()
        tag.entity = enemy
        tag.grace = 0
        tag.meter.reset()
      }
      const damaged = tag.meter.update(enemy.health, enemy.maxHealth, dt)
      const body = enemy.b
      const actor = world.rigs[i].root.position
      const engagement = enemy.engaged
      tag.grace = engagement || damaged ? 1.3 : Math.max(0, tag.grace - dt)
      const visible = bars !== 'off' && enemy.health > 0 && !enemy.passive && world.rigs[i].root.visible &&
        (bars === 'always' || tag.grace > 0) &&
        view.project(actor.x, actor.y + body.height + .26, actor.z + .35, tag.screen) && this.inSight(world, actor.x, actor.y)
      const node = tag.meter.node
      if (!visible) { node.hidden = true; return }
      if (enemy.spawn.boss || enemy.spawn.captain || enemy.spawn.encounter) {
        node.hidden = true
        if (tag.grace > 0) captain = tag
        return
      }
      node.style.opacity = String(bars === 'always' || engagement ? 1 : Math.min(1, tag.grace * 2.25))
      tag.guard.hidden = enemy.guard === 0
      if (enemy.guard > 0) tag.guard.style.transform = 'scaleX(' + Math.min(1, enemy.guard / shieldCapacity) + ')'
      this.place(node, tag.screen, 32, width, height)
    })
    if (captain?.entity) {
      if (this.activeCaptain !== captain) this.captain.reset()
      this.activeCaptain = captain
      const enemy = captain.entity
      const boss = enemy.spawn.boss
      const action = enemy.current?.kind
      const tell = enemy.state === 'windup' && action ? ({
        slam: 'Jump the line', rush: 'Rush', sweep: 'Low sweep', cleave: 'Unblockable cleave',
        hook: 'Pull', counter: 'Counter', slash: 'Cut', duel: 'Quick cut',
      } as Partial<Record<string,string>>)[action] : undefined
      this.captain.name(enemy.spawn.name! + (boss ? ' · ' + bosses[boss].stages[Number(enemy.second)] +
        ' · ' + (tell ?? (enemy.braced ? 'Braced' : 'Open')) : ''))
      this.captain.update(enemy.health, enemy.maxHealth, dt)
      this.captain.node.style.opacity = String(Math.min(1, captain.grace * 2.25))
      this.captain.node.hidden = false
    } else this.hideCaptain()
  }

  private hideCaptain() {
    this.activeCaptain = undefined
    this.captain.node.hidden = true
  }

  private inSight(world: District, x: number, y: number) {
    const b = world.player.b
    return clearLine(b.x, b.y + 1.04, x, y + 1.04, world.solids) &&
      clearLine(b.x, b.y + 1.64, x, y + 1.64, world.solids)
  }

  private person(tag: PersonTag, world: District, view: View, width: number, height: number, priority: boolean) {
    const { fixture, node } = tag
    const b = world.player.b
    if (!world.showsPerson(fixture, priority ? fixture : undefined) ||
        Math.abs(fixture.x - b.x) > 8 || Math.abs(fixture.y - b.y) > 2.25 || !this.inSight(world, fixture.x, fixture.y) ||
        !view.project(fixture.x, fixture.y + (fixture.witness ? 1.84 : people[fixture.person].height + .2), -.25, tag.screen)) { node.hidden = true; return }
    node.classList.toggle('target', priority && world.mayTalk(fixture))
    node.classList.toggle('unavailable', !world.mayTalk(fixture))
    this.place(node, tag.screen, 60, width, height, priority)
  }

  private place(node: HTMLElement, anchor: ScreenPoint, half: number, width: number, height: number, priority = false) {
    if (anchor.y < 55 || anchor.y > height - 65) { node.hidden = true; return }
    const x = clamp(anchor.x, half + 7, width - half - 7)
    for (let lift = 0; lift <= (priority ? 2 : 1); lift++) {
      const y = anchor.y - lift * 23
      if (y < 55 || this.occupied.some(other => Math.abs(other.x - x) < other.half + half && Math.abs(other.y - y) < 18)) continue
      node.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0) translate(-50%, -100%)'
      node.hidden = false
      this.occupied.push({ x, y, half })
      return
    }
    node.hidden = true
  }
}
