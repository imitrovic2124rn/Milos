import { bosses, bossMove } from './bosses'
import { weapons, type Weapon } from './kit'
import { approach, body, clamp, clearLine, fits, groundAhead, move, stepFloor } from './collision'
import { vulnerableWind, attack, stats, guardPressure, finished, lightMove, moves, overheadMove, phase, spearMove, strike, type Attack, type Move } from './combat'
import type { Faction, Point, Spawn } from './campaign'
import type { Stone } from './level'
import type { Defense, Milos } from './player'
import { hears, reachableCue, type Noise } from './tactics'
import { Equipment, type Component, type Condition } from './equipment'
import { encounters, surrenderAt, type EncounterRecord, type Outcome } from './encounters'

export const shieldCapacity = 3

type State = 'waiting' | 'patrol' | 'investigate' | 'searching' | 'returning' | 'alert' | 'approach' | 'windup' | 'attack' | 'recovery' | 'stagger' | 'yielded' | 'released' | 'dead'
interface Hit { interrupted?:boolean; response: 'hit' | 'block' | 'break'; part?: Component; condition?: Condition }
interface Events {
  cue(type: string): void
  defend(kind: Move, source: Enemy): Defense
  timber?(source:Enemy):boolean
  hazard(kind: 'bolt' | 'censer' | 'slam', source: Enemy): void
  canTell?(source: Enemy): boolean
}
// Retreat is the inner trigger. Attack distance and reaction timers are
// independent of travel speed, including captain and boss variants.
const style = {
  warden: { action: 'slash', distance: 2.37, retreat: 0, speed: 3.35, acceleration: 37, health: 4 },
  spear: { action: 'thrust', distance: 4.28, retreat: 1.50, speed: 4.15, acceleration: 38, health: 3 },
  bow: { action: 'bolt', distance: 12.8, retreat: 3.3, speed: 3.25, acceleration: 33, health: 3 },
  hook: { action: 'hook', distance: 3.49, retreat: 0, speed: 3.85, acceleration: 34, health: 3 },
  lamp: { action: 'slash', distance: 2.47, retreat: 0, speed: 3.4, acceleration: 31, health: 4 },
  duelist: { action: 'duel', distance: 2.92, retreat: 1.1, speed: 5.1, acceleration: 48, health: 4 },
  armiger: { action: 'slash', distance: 2.52, retreat: 0, speed: 3.25, acceleration: 24, health: 5 },
} as const
const exposedWarden = { ...style.warden, speed: 4.05 }
const steering = {
  gap: .32, contact: .18, brake: 44, settle: .38, retreatBand: .65, backstep: .45, hold: .36,
  search: 3.2, return: 3.05, post: 3.6,
}
function arrive(offset: number, speed: number) {
  return Math.sign(offset) * Math.min(speed, Math.abs(offset) * 6)
}
export const enemyArchetypes = Object.keys(style) as Spawn['type'][]

export class Enemy {
  b
  facing = -1
  private shiftTime = 0
  private backstep: number = -steering.hold
  private closing = false
  private patrolTurn = 0

  private pursue(offset: number, range: number, speed: number) {
    // Stop inside range. Resume only once the target leaves the outer band.
    const remaining = Math.abs(offset) - range
    if (remaining > 0) this.closing = true
    if (remaining <= -steering.settle + .02) this.closing = false
    return this.closing ? Math.sign(offset) * arrive(remaining + steering.settle, speed) : 0
  }
  working = false
  // Stay within the ordinary patrol lane. The back turn is a real opening.
  private work(dt:number,solids:readonly Stone[],others:Enemy[]){
    const duty=this.spawn.duty!
    this.shiftTime=(this.shiftTime+dt)%6
    const outbound=this.shiftTime<3.8
    const station=duty==='toll'?23.48:duty==='brace'?65.6:23.14
    const destination=outbound?station:this.spawn.x-.74
    const dx=destination-this.b.x
    if(Math.abs(dx)>.14 && this.canMove(Math.sign(dx),solids,others)){
      this.facing=Math.sign(dx)
      return arrive(dx,1.35)
    }
    this.working=outbound
    this.facing=outbound && duty!=='brace'?1:-1
    return 0
  }
  state: State = 'patrol'
  timer = 0
  health: number
  readonly maxHealth: number
  guard = 0
  death = 0
  current: Attack | null = null
  feint = 0
  readonly equipment: Equipment
  outcome?: Outcome
  get passive() { return this.state === 'dead' || this.state === 'yielded' || this.state === 'released' || this.state === 'waiting' }
  get shielded() { return this.equipment.intact('shield') }
  get engaged() { return !this.passive && this.state !== 'patrol' && this.state !== 'investigate' && this.state !== 'searching' && this.state !== 'returning' }
  get disarmed() { return this.equipment.condition('spear') === 'broken' }
  bossActive = false
  second = false
  get braced() {
    return this.bossActive && !this.passive && this.state !== 'stagger' && this.state !== 'recovery' &&
      !(this.state === 'alert' && this.timer > .83)
  }
  private attacks = 0
  private shift() {
    const id = this.spawn.boss
    if (!id || this.second || this.passive) return
    if (this.health > this.maxHealth / 2 && !(id === 'march' && (!this.shielded || this.guard > 0 || this.attacks >= 2))) return
    this.second = true
    this.attacks = 0
    this.timer = Math.max(this.timer, .52)
    if (this.state !== 'stagger' && !this.current) this.state = 'alert'
  }
  private poise = 0
  private search?: { x: number; time: number; kind: 'sound' | 'bell' | 'sight' }
  private lastSeen?: number
  private returnTo?: number
  private listenAgain = 0
  private lastObserved: Attack | null = null
  private observedStyle = ''
  private repeats = 0
  private memory = 0
  private adaptAgain = 0
  private specialAgain = 0
  private lastMove?: Move
  private shots = 0
  private post?: number
  private dropTime = 0

  constructor(readonly spawn: Spawn, readonly faction: Faction = 'iron') {
    const warden = spawn.type === 'warden'
    this.b = body(spawn.x, spawn.y, warden ? 1.13 : .95, spawn.type === 'bow' ? 2.18 : 2.4)
    this.maxHealth = spawn.boss ? bosses[spawn.boss].hp : spawn.captain === 'final' ? 8 : spawn.captain === 'mid' ? 6 : spawn.encounter === 'radan-approach' ? 5 : style[spawn.type].health
    this.health = this.maxHealth
    if (spawn.wake) this.state = 'waiting'
    const parts: Component[] = []
    if (warden) parts.push('shield')
    if (spawn.type === 'spear') parts.push('spear')
    if (spawn.captain || spawn.encounter === 'radan-approach' || spawn.type === 'armiger') parts.push('helmet')
    this.equipment = new Equipment(parts)
  }

  restore(record: EncounterRecord) {
    this.equipment.restore(record.damage)
    this.outcome = record.outcome
    if (record.outcome === 'fallen') { this.health = 0; this.state = 'dead'; this.death = 1 }
    else if (record.outcome === 'fight') {
      this.health = encounters[this.spawn.encounter!].threshold
      this.state = 'patrol'
    }
    else this.state = record.outcome
  }

  release() {
    this.outcome = this.state = 'released'
    this.timer = 0
    this.current = null
    this.b.vx = 0
  }

  resume() {
    this.outcome = 'fight'
    this.state = 'alert'
    this.timer = .55
  }

  listen(sound: Point, kind: Noise, solids: readonly Stone[]) {
    if (this.spawn.boss || this.spawn.practice || this.current || this.passive || this.state === 'stagger' || this.search || this.listenAgain > 0 ||
        (kind !== 'bell' && this.state !== 'patrol') ||
        !hears(this.faction, this.b, sound, kind, solids)) return false
    const x = this.localCue(sound.x, solids)
    if (Math.abs(x - this.b.x) < .36 && Math.abs(sound.x - this.b.x) > 1) return false
    this.working=false
    this.search = { x, time: kind === 'bell' ? (this.spawn.duty === 'winch' ? 4.2 : 3.1) : 2.25, kind: kind === 'bell' ? 'bell' : 'sound' }
    this.listenAgain = 4.8
    this.state = 'investigate'
    return true
  }

  private localCue(x: number, solids: readonly Stone[]) {
    return reachableCue(this.b, Math.min(this.spawn.max - .65, Math.max(this.spawn.min + .65, x)), solids)
  }

  private observe(action: Attack | null, visible: boolean, dt: number) {
    this.adaptAgain -= dt
    this.memory -= dt
    if (this.memory <= 0) this.repeats = 0
    if (!visible || !action || action === this.lastObserved || phase(action) !== 'active') return
    this.lastObserved = action
    const habit = lightMove(action.kind) ? 'light' : 'overhead'
    this.repeats = habit === this.observedStyle ? this.repeats + 1 : 1
    this.observedStyle = habit
    this.memory = 3.4
  }

  receive(kind: Move, sourceX: number, equipmentHit = false, damage = moves[kind].damage, weapon: Weapon = 'mace', pressure=false, strain=weapons[weapon].pressure): Hit | undefined {
    if (this.passive) return undefined
    const direction = Math.sign(this.b.x - sourceX) || 1
    const guarding = this.shielded && this.facing === -direction &&
      (pressure && this.state==='stagger' || this.state === 'alert' || this.state === 'approach' || this.state === 'patrol' ||
        this.current?.kind === 'rush' && phase(this.current) === 'windup')
    const hit: Hit = { response: 'hit' }
    const overhead = overheadMove(kind)
    const exposedSpear = this.equipment.intact('spear') && (this.state === 'recovery' || this.state === 'stagger' ||
      this.current && (this.current.kind === 'airThrust' || this.current.kind === 'sweep') && phase(this.current) === 'windup')
    if (equipmentHit) {
      hit.part = guarding && kind !== 'fall' ? 'shield' : overhead && exposedSpear ? 'spear' :
        overhead && this.equipment.intact('helmet') ? 'helmet' : undefined
      if (hit.part) hit.condition = this.equipment.hit(hit.part, pressure&&hit.part==='shield'?'charge':kind, weapon)
    }
    if (guarding && kind !== 'fall') {
      this.guard += pressure?3.1:guardPressure(kind, strain)
      if (this.guard < shieldCapacity && hit.condition !== 'broken') {
        this.b.vx = direction * (lightMove(kind) ? 1 : 2.5)
        return { ...hit, response: 'block' }
      }
      this.guard = 0
      this.health -= kind === 'charge' && (!this.braced||pressure) ? 2 : 1
      this.stagger(this.spawn.boss ? .79 : 1.28, direction * 3)
      hit.response = 'break'
    } else if (hit.part === 'spear') {
      // A punish against the haft trades health damage for a disarm.
      if (hit.condition === 'broken') this.stagger(.72, direction * 2.5)
      hit.response = hit.condition === 'broken' ? 'break' : 'block'
    } else {
      const modifier = !equipmentHit || !overhead ? 0 : hit.part === 'helmet' ? -1 : this.equipment.condition('helmet') === 'broken' ? 1 : 0
      // A committed captain absorbs glancing hits. A broken component,
      // a timed parry or an actual recovery gives the full punish.
      const interrupt = !this.spawn.boss && overhead && vulnerableWind(this.current)
      const committed = this.braced
      this.health -= committed ? Math.min(2, damage + modifier) : damage + modifier
      if (interrupt && this.health>0) {
        hit.interrupted=true
        this.stagger(.92)
        this.specialAgain=3.3
        this.poise=1.16
      } else if (this.health <= 0 || !committed && this.poise <= 0 || hit.condition === 'broken') {
        this.stagger((lightMove(kind) ? .24 : .71) * weapons[weapon].stagger, direction * (lightMove(kind) ? 3.1 : 5))
        this.poise = lightMove(kind) ? .36 : .95
      }
    }
    const id = this.spawn.encounter
    if (id && surrenderAt(id, this.health, this.equipment.condition(encounters[id].component) === 'broken', this.outcome)) {
      this.health = Math.max(1, this.health)
      this.stagger(.55)
      this.outcome = this.state = 'yielded'
    } else if (id && this.health <= 0) this.outcome = 'fallen'
    return hit
  }

  stagger(duration: number, knockback = 0) {
    this.working=false
    this.timer = duration
    this.current = null
    this.feint = 0
    this.search = undefined
    this.dropTime = this.backstep = 0
    this.closing = false
    this.b.vx = knockback
    this.state = this.health <= 0 ? 'dead' : 'stagger'
  }

  update(dt: number, player: Pick<Milos,'b'|'health'|'current'>, solids: readonly Stone[], others: Enemy[], events: Events) {
    const b = this.b
    const boss = this.spawn.boss
    if (boss && !this.passive) {
      if (!this.bossActive) return
      this.shift()
    }
    if (this.state === 'dead') this.death += dt
    this.timer -= dt
    this.backstep -= dt
    this.patrolTurn -= dt
    this.poise -= dt
    this.listenAgain -= dt
    this.specialAgain -= dt
    this.dropTime = Math.max(0, this.dropTime - dt)
    if (this.state === 'released' || this.state === 'waiting') return
    if (this.state === 'yielded') {
      b.vx = 0
      move(b, solids, dt)
      b.vy = b.grounded ? 0 : Math.max(-20, b.vy - 24 * dt)
      return
    }
    const dx = player.b.x - b.x
    const distance = Math.abs(dx)
    const kind = this.spawn.type
    const tactic = this.disarmed ? style.warden : kind === 'warden' && !this.shielded ? exposedWarden : style[kind]
    const rise = player.b.y - b.y
    const onShift=this.spawn.duty && this.state==='patrol' && !this.search
    // The toll guard looks down the lane, the fitter under the deck,
    // and the sentry along the winch walk. A near threat always wins.
    const overlook=onShift && (this.spawn.duty==='toll'?rise>2.55:
      this.spawn.duty==='brace'?rise>2.35:rise < -2.7)
    const distracted=onShift && this.working && dx*this.facing<0
    const visible = (!overlook || distance<1.15 && Math.abs(rise)<2.5) &&
      (!distracted || distance<3.2) && player.health > 0 && distance < 17.5 && Math.abs(rise) < 4.25 &&
      clearLine(b.x, b.y + 1.23, player.b.x, player.b.y + 1.23, solids)
    this.working=false
    if (this.faction === 'pale') this.observe(player.current, visible, dt)
    if (visible && (!this.search || this.search.kind !== 'bell' || distance < 2.2)) {
      this.lastSeen = player.b.x
      this.search = undefined
      this.returnTo = undefined
    }
    let speed = 0
    const drop = this.spawn.drop
    const lastAtEdge = !visible && this.lastSeen !== undefined && drop && Math.abs(this.lastSeen - drop.edge) < 2.1
    const seenBelow = visible && drop && rise < -1.2 && Math.abs(player.b.x - drop.edge) < 4
    if (drop && !this.current && !this.passive && this.state !== 'stagger' &&
        Math.abs(b.y - drop.fromY) < .08 && (lastAtEdge || seenBelow)) this.dropTime = 1.9
    let takingDrop = Boolean(drop && this.dropTime > 0 && b.y > drop.toY + .07 && !this.passive)
    if (this.current) {
      const a = this.current
      const fake = this.feint > 0
      this.feint -= dt
      const before=phase(a)
      if (!fake || a.time < .17) a.time += dt
      if(!this.spawn.boss&&vulnerableWind(a)&&a.time-dt<stats(a).wind*.28)events.cue('scrape')
      if (fake && a.time >= .17) speed = this.canMove(-this.facing, solids, others) ? -this.facing * 1.8 : 0
      if (a.kind === 'counter' && a.time < .28) speed = -this.facing * 3.65
      if (boss === 'bell' && a.kind === 'counter' && a.time > .4 && a.time < .68) speed = this.facing * 4.2
      if (a.kind === 'rush' && phase(a) === 'active') {
        if (!b.grounded || !this.canMove(this.facing, solids, others)) {
          a.time = moves.rush.wind + moves.rush.active + .001
          b.vx = 0
        } else speed = this.facing * 10.2
      }
      const stage = phase(a)
      this.state = stage === 'active' ? 'attack' : stage
      if (stage === 'active') {
        const first = a.time - dt < stats(a).wind
        if (first) events.cue('whoosh')
        if (first && a.kind === 'slam') events.hazard('slam', this)
        if (a.kind === 'bolt' || a.kind === 'censer') {
          if (first) events.hazard(a.kind, this)
        } else if (strike(a, b, this.facing, player.b, solids)) {
          const response=events.defend(a.kind,this)
          if(response!=='miss')a.connected=true
          if (response === 'parry') this.stagger(1.02, -this.facing * 3.8)
        }
      }
      if (a.kind==='slam' && before==='active' && stage==='recovery' && !a.connected && events.timber?.(this)){
        a.embedded=true
      }
      if (this.current && finished(a)) {
        this.lastMove = a.kind
        if (a.kind === 'bolt' && ++this.shots % 2 === 0 && !this.spawn.practice) {
          const posts = this.spawn.posts ?? [this.spawn.x - 2.15, this.spawn.x + 2.15]
          const chosen = posts.reduce((best, x) => Math.abs(x - b.x) > Math.abs(best - b.x) ? x : best, b.x)
          const reachable = this.localCue(chosen, solids)
          if (Math.abs(reachable - b.x) > .65) { this.post = reachable; this.timer = 1.35 }
        }
        this.current = null
        this.state = 'approach'
      }
    } else if (boss && this.state !== 'dead') {
      if (this.timer <= 0) {
        this.state = 'approach'
        const offset = visible ? dx : (this.lastSeen ?? this.spawn.x) - b.x
        if (Math.abs(offset) > .12) this.facing = Math.sign(offset)
        const action = bossMove(boss, this.second, this.attacks, distance, rise, this.shielded)
        if (action && visible && b.grounded && (events.canTell?.(this) ?? true)) {
          this.attacks++
          this.begin(action, rise, distance, events)
        } else if (!visible) speed = arrive(offset, tactic.speed)
        else if (rise > 1.5 && distance < 1.35) speed = -this.facing * 1.85
        else speed = this.pursue(offset, 2.18, tactic.speed)
      }
    } else if (takingDrop && drop) {
      // Follow a fixed landing rather than tracking Miloš across the lip.
      this.lastSeen = undefined
      this.search = undefined
      this.state = 'approach'
      const offset = drop.toX - b.x
      if (Math.abs(offset) > .095) speed = Math.sign(offset) * Math.min(3.45, Math.abs(offset) * 12)
      else b.vx = 0
      if (Math.abs(b.x - drop.edge) > 2.3) takingDrop = false
    } else if (this.state !== 'dead' && this.spawn.practice) {
      if (this.state !== 'stagger' || this.timer <= 0) {
        this.state = 'patrol'
        const drill = this.spawn.drill ?? 'slash'
        const ready = drill === 'airThrust' ? rise > .8 && rise < 3.6 && !player.b.grounded :
          Math.abs(rise) < (drill === 'bolt' ? 3.75 : 1.2)
        if (this.spawn.practice === 'drill' && this.timer <= 0 && visible &&
            distance < (drill === 'rush' ? 5.2 : moves[drill].reach) && ready &&
            (drill !== 'rush' || this.shielded) && (!spearMove(drill) || !this.disarmed) && (events.canTell?.(this) ?? true)) {
          this.facing = Math.sign(dx) || this.facing
          this.begin(drill, rise, distance, events)
          this.state = 'windup'
          this.timer = this.spawn.cadence ?? 2.6
        }
      }
    } else if (this.state !== 'dead' && (this.state !== 'stagger' || this.timer <= 0)) {
      if (!visible && !this.search && this.lastSeen !== undefined) {
        this.search = { kind: 'sight', x: this.localCue(this.lastSeen, solids), time: 2.4 }
        this.lastSeen = undefined
      }
      if (this.search) {
        this.search.time -= dt
        const offset = this.search.x - b.x
        if (Math.abs(offset) > .48 && this.canMove(Math.sign(offset), solids, others)) {
          this.state = 'investigate'
          this.facing = Math.sign(offset)
          speed = arrive(offset, steering.search)
        } else {
          // The winch keeper inspects the pulley until the bell dies out.
          if (this.state !== 'searching' && !(this.spawn.duty==='winch' && this.search.kind==='bell'))
            this.search.time = Math.min(this.search.time, .72)
          this.state = 'searching'
        }
        if (this.search.time <= 0) {
          if (this.search.kind === 'sight') {
            this.returnTo = this.localCue(this.spawn.x, solids)
            this.timer = 3.1
          }
          this.search = undefined
        }
      } else if (!visible && this.returnTo !== undefined) {
        const offset = this.returnTo - b.x
        const direction = Math.sign(offset)
        this.state = 'returning'
        if (Math.abs(offset) <= .58 || this.timer <= 0 || !this.canMove(direction, solids, others)) this.returnTo = undefined
        else { this.facing = direction; speed = arrive(offset, steering.return) }
      } else if (visible && this.post !== undefined && this.timer > 0 && Math.abs(this.post - b.x) > .35 && distance > 1.8) {
        this.state = 'approach'
        const side = Math.sign(this.post - b.x)
        if (this.canMove(side, solids, others)) {
          this.facing = Math.sign(dx) || this.facing
          speed = arrive(this.post - b.x, steering.post)
        }
        else this.post = undefined
      } else if (!visible) {
        this.state = 'patrol'
        if (this.spawn.duty) speed = this.work(dt, solids, others)
        else {
          if (this.patrolTurn <= 0 && !this.canMove(this.facing, solids, others) &&
              this.canMove(-this.facing, solids, others)) {
            this.facing *= -1
            this.patrolTurn = .45
          }
          const end = this.facing > 0 ? this.spawn.max - .55 : this.spawn.min + .55
          speed = arrive(end - b.x, tactic.speed * .34)
        }
      } else if (this.state === 'patrol' || this.state === 'investigate' || this.state === 'searching' || this.state === 'returning') {
        this.state = 'alert'
        this.timer = .17
      } else if (this.state !== 'alert' || this.timer <= 0) {
        this.state = 'approach'
        if (distance > .12) this.facing = Math.sign(dx)
        const ranged = kind === 'bow'
        const slots = others.some(other => other !== this && other.current && ((other.current.kind === 'bolt') === ranged || Math.abs(other.b.x-player.b.x)<4.6 || distance<4.6) &&
          Math.abs(other.b.y - b.y) < 3.4 && Math.abs(other.b.x - b.x) < 9 &&
          clearLine(b.x, b.y + 1, other.b.x, other.b.y + 1, solids))
        const shield = this.faction === 'iron' && kind === 'spear' && !this.disarmed ? others.find(other =>
          other.shielded && !other.passive && other.state !== 'stagger' &&
          Math.abs(other.b.y - b.y) < 1 && (other.b.x - b.x) * this.facing > .8 &&
          (player.b.x - other.b.x) * this.facing > .6 &&
          Math.abs(other.b.x - b.x) < 7.1 &&
          clearLine(b.x, b.y + 1, other.b.x, other.b.y + 1, solids)) : undefined
        const separation = shield ? Math.abs(shield.b.x - b.x) : 0
        const saltRetreat = this.faction === 'salt' && kind === 'hook' && distance < 2.1 &&
          (this.spawn.x - b.x) * this.facing < -.45 && this.canMove(-this.facing, solids, others)
        const special = this.specialAgain <= 0 && this.spawn.specials !== false && b.grounded
          ? this.special(player, distance, rise) : undefined
        const aimHeight = special === 'airThrust' ? 1.65 : 1.02
        const occupiedLane = others.some(e => {
          if (e === this || e.passive) return false
          const t = (e.b.x - b.x) / (dx || .001)
          const height = b.y + aimHeight + t * (rise + .92 - aimHeight)
          return t > .09 && t < .91 && height > e.b.y + .22 && height < e.b.y + e.b.height
        })
        const canAttack = !slots && !occupiedLane && (events.canTell?.(this) ?? true)
        const crowded = slots && distance < 3.15 && this.canMove(-this.facing, solids, others)
        const retreat = saltRetreat ? 2.1 : tactic.retreat
        if (this.backstep <= -steering.hold && distance < retreat) this.backstep = steering.backstep
        const backing = this.backstep > 0 && retreat > 0 && distance < retreat + steering.retreatBand &&
          this.canMove(-this.facing, solids, others)
        if (!backing && this.backstep > 0) this.backstep = 0
        if(crowded) speed=-this.facing*1.65
        else if (special && canAttack) {
          this.specialAgain = special === 'rush' || special === 'slam' ? 4.4 : 3.3
          this.attacks++
          this.begin(special, rise, distance, events)
        } else if (shield && separation < 2.05 && this.canMove(-this.facing, solids, others)) speed = -this.facing * 1.9
        else if (shield && separation > 2.85 && distance > tactic.distance) speed = this.facing * 2.65
        else if (backing) speed = -this.facing * arrive(retreat + steering.retreatBand - distance + .08, Math.min(3.7, tactic.speed))
        else if (distance < tactic.distance && Math.abs(rise) < (ranged ? 3.9 : 1.55) && canAttack) {
          let action: Move = tactic.action
          const next = ++this.attacks
          if (kind === 'lamp' && next % 2 === 1) action = 'censer'
          if (this.spawn.captain === 'mid' && next % 3 === (this.spawn.encounter === 'radan-court' ? 1 : 0) ||
              this.spawn.captain === 'final' && this.health <= 4 && next % 2 === 0) action = 'cleave'
          const adapted = this.faction === 'pale' && this.repeats >= 2 && this.adaptAgain <= 0 && action === 'duel'
          if (adapted) {
            if (this.observedStyle === 'overhead') this.feint = .54
            else if (!this.spawn.captain || this.spawn.captain === 'mid' || this.health <= 4) action = 'cleave'
            this.repeats = 0
            this.adaptAgain = 4.1
          } else if (action === 'duel' && next % 3 === 2) this.feint = .47
          this.begin(action, rise, distance, events)
        } else if ((slots || occupiedLane) && distance < 2.6 && this.canMove(-this.facing, solids, others)) speed = -this.facing * 1.7
        else if (!shield || separation > 2.5) {
          const range = slots || occupiedLane ? Math.max(3.5, tactic.distance) : tactic.distance
          speed = this.pursue(dx, range, tactic.speed)
        }
      }
    }
    // Resolve a pre-existing overlap by walking out on the free side.
    // Never displace a neighbour or move a committed attacker off its mark.
    if (!this.current && !this.passive && !this.spawn.practice && !takingDrop && this.state !== 'stagger') {
      for (const other of others) {
        if (other === this || other.passive || Math.abs(other.b.y - b.y) > 1.35) continue
        const gap = b.x - other.b.x
        if (Math.abs(gap) >= (b.width + other.b.width) / 2 + steering.gap - .001) continue
        const away = Math.sign(gap) || (others.indexOf(this) < others.indexOf(other) ? -1 : 1)
        if (this.canMove(away, solids, others)) speed = away * 1.8
        break
      }
    }
    if (speed && !takingDrop && !this.canMove(Math.sign(speed), solids, others)) speed = 0
    const acceleration = this.current?.kind === 'rush' ? 86 :
      this.state === 'stagger' || this.state === 'dead' ? 17 :
      speed * b.vx < 0 || Math.abs(speed) < Math.abs(b.vx) ? steering.brake : tactic.acceleration
    b.vx = approach(b.vx, speed, acceleration * dt)
    if (this.state !== 'dead' && b.vx !== 0) {
      const direction = Math.sign(b.vx)
      for (const other of others) {
        if (other === this || other.passive || Math.abs(other.b.y - b.y) > 1.35) continue
        const distance = (other.b.x - b.x) * direction
        if (distance <= 0) continue
        const space = Math.max(0, distance - (b.width + other.b.width) * .5 - steering.gap)
        // Match a moving queue before reaching the hard collision limit.
        const lead = Math.max(0, other.b.vx * direction)
        const limit = lead + Math.sqrt(2 * steering.brake * space)
        b.vx = direction * Math.min(Math.abs(b.vx), limit, space / dt)
      }
    }
    // A forward rush can reach its target before the active window ends.
    // Limit travel, never the attack clock. A jump or dash past still works.
    if (this.current && dx * this.facing > 0 && b.vx * this.facing > 0 &&
        Math.abs(rise) < 1.35 && (this.current.kind === 'rush' || this.current.kind === 'counter')) {
      const room = Math.max(0, distance - (b.width + player.b.width) / 2 - steering.contact)
      b.vx = this.facing * Math.min(Math.abs(b.vx), room / dt)
    }
    const lo = Math.min(0, this.spawn.min - b.x) / dt
    const hi = Math.max(0, this.spawn.max - b.x) / dt
    b.vx = clamp(b.vx, lo, hi)
    if (!takingDrop && b.grounded && b.vx && !groundAhead(b.x + Math.sign(b.vx) * .55, b.y, solids)) b.vx = 0
    move(b, solids, dt)
    b.vy = Math.max(-20, b.vy - 24 * dt)
  }

  private special(player: Pick<Milos,'b'|'health'|'current'>, distance: number, rise: number): Move | undefined {
    if (this.shielded && distance > 3.05 && distance < 5.35 && Math.abs(rise) < .72) return 'rush'
    if (this.equipment.intact('spear')) {
      if (!player.b.grounded && rise > .84 && rise < 3.55 && distance < 3.15) return 'airThrust'
      if (this.lastMove === 'thrust' && distance < 3.45 && Math.abs(rise) < .65) return 'sweep'
    }
    if (this.spawn.type === 'armiger' && distance < 2.86 && Math.abs(rise) < .7) return 'slam'
    if (this.spawn.type === 'duelist' && !this.spawn.encounter && this.attacks > 0 && distance > 1.3 && distance < 2.72 &&
        Math.abs(rise) < .9 && (this.attacks % 3 === 1 || this.repeats >= 2 && this.observedStyle === 'overhead')) return 'counter'
  }

  private begin(kind: Move, rise: number, distance: number, events: Events) {
    this.closing = false
    this.backstep = 0
    this.current = attack(kind)
    if (kind === 'slam' && this.spawn.boss === 'sluice') this.current.wave = this.second ? 5.5 : 4.25
    if (kind === 'bolt') this.current.aim = clamp((rise - .09) / Math.max(1, distance), -.36, .36)
    this.state = 'windup'
    events.cue(kind === 'rush' || kind === 'slam' || kind === 'cleave' || kind === 'hook' || kind === 'censer' ? 'warning' : 'tell')
  }

  private canMove(direction: number, solids: readonly Stone[], others: Enemy[]) {
    const b = this.b
    const probe = b.x + direction * .62
    const next = b.x + direction * .08
    return probe >= this.spawn.min && probe <= this.spawn.max && groundAhead(probe, b.y, solids) &&
      (fits(b, next, b.y, solids) || b.grounded && stepFloor(b, next, solids) > b.y) &&
      !others.some(e => e !== this && !e.passive && Math.abs(e.b.y - b.y) <= 1.35 &&
        (e.b.x - b.x) * direction > 0 &&
        Math.abs(e.b.x - b.x) <= (b.width + e.b.width) * .5 + steering.gap + .0001 &&
        e.b.vx * direction <= 0)
  }
}
