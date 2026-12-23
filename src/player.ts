import { motion as tune } from './locomotion'
import { refillLinen, shield, activeWeapon, defense, equip, recovery, startKit, weapons, type Item, type Kit } from './kit'
import { approach, body, clamp, fits, ledge, move } from './collision'
import { attack, chainMove, finished, guardable, moves, stats, parryable, phase, type Attack, type Move } from './combat'
import type { Input } from './input'
import type { Stone, TraversalChain } from './level'
import type { Practice } from './tutorial'
import { clearTravel, kickWall, planVault, vaultPoint, type TraversalSpace, type VaultPath } from './traversal'

export const maxHealth = 5
export const guardCapacity = 4
export type Defense = 'miss' | 'hurt' | 'block' | 'parry' | 'break'
type Traversal = { kind: 'free' | 'crouch' } |
  ({ kind: 'mantle'; start: number; time: number } & NonNullable<ReturnType<typeof ledge>>) |
  { kind: 'vault'; path: VaultPath; time: number } |
  { kind: 'slide' | 'kick'; time: number } | { kind: 'chain'; chain: TraversalChain; approach: number; climb: number }

const standingHeight = 2.21
const crouchHeight = 1.09

export class Milos {
  b
  facing = 1
  health = maxHealth
  posture = 0
  guarding = false
  parry = 0
  invulnerable = 0
  practiceInvulnerable = false
  zipTime = 0
  get launchedFrom(){return this.chainFlight?this.recentChain:undefined}
  private chainFlight = false
  private departed = new Set<string>()
  private recentChain?: string
  private regrab = 0
  stun = 0
  dodge = 0
  dodgeDirection = 1
  private dodgeProtection = 0
  dodgeCooldown = 0
  landing = 0
  death = 0
  current: Attack | null = null
  traversal: Traversal = { kind: 'free' }
  get mantle() { return this.traversal.kind === 'mantle' ? this.traversal : null }
  private heavyBuffer = 0
  private vaultFollow = 0
  private ran = 0
  private lastWall?: Stone
  private kicked = 0
  private fallStart = 0
  private coyote = 0
  private variableJump = false
  private slideBuffer = 0
  private jumpBuffer = 0
  private dodgeBuffer = 0
  private lightBuffer = 0
  private dropped?: Stone
  private opening=0
  private heldBrace=0
  get techniqueHint() {
    return this.opening>0?(this.weapon==='sword'?'J · Advance':'J · Return'):this.heldBrace>=.35?'J · Brace':''
  }
  private guardHeld = false

  applying = 0
  healing = 0
  private nextTick = 0
  constructor(x: number, y: number, readonly kit: Kit = startKit()) { this.b = body(x, y, .94, standingHeight) }

  private strike(kind:Move) {
    const a=attack(kind,this.weapon)
    a.piece=this.kit.ready[this.kit.slot]!
    return a
  }
  get weapon() { return activeWeapon(this.kit) }
  get freeHands() {
    return this.health > 0 && !this.current && this.stun <= 0 && this.dodge <= 0 &&
      !this.guarding && !this.applying && this.traversal.kind === 'free' && this.b.grounded
  }
  change(item: Item, slot?: 0 | 1) {
    if(!this.freeHands||!equip(this.kit,item,slot)) return false
    this.opening=0
    return true
  }
  swap() {
    if (!this.freeHands || !this.kit.ready[0] || !this.kit.ready[1]) return false
    this.opening=0
    this.kit.slot = this.kit.slot ? 0 : 1
    return true
  }
  clearAttackBuffer() { this.opening=this.heldBrace=this.lightBuffer=this.heavyBuffer=0 }
  clearCommands() {
    this.clearAttackBuffer()
    this.slideBuffer = this.jumpBuffer = this.dodgeBuffer = 0
    this.guardHeld = this.guarding = false
    this.parry = 0
  }
  bandage() {
    if (!this.freeHands || this.healing || this.health >= maxHealth || !this.kit.charges) return false
    this.applying = recovery.apply
    this.clearCommands()
    return true
  }
  rest() {
    this.health = maxHealth
    refillLinen(this.kit)
    this.healing = this.applying = 0
  }

  canGrab(chain: TraversalChain, solids: readonly Stone[]) {
    const b = this.b
    if (this.applying || this.health <= 0 || this.stun > 0 || this.current || this.dodge > 0 || this.traversal.kind !== 'free') return false
    if (this.departed.has(chain.id) && !b.grounded || this.regrab > 0 && this.recentChain === chain.id) return false
    const y = clamp(b.y, chain.bottom, chain.top)
    return Math.abs(b.x - chain.x) <= .82 && Math.abs(b.y - y) <= .42 && clearTravel(b, b.x, b.y, chain.x, y, solids)
  }

  grab(chain: TraversalChain, solids: readonly Stone[], practice?: (action: Practice) => void) {
    if (!this.canGrab(chain, solids)) return false
    const b = this.b
    if (this.chainFlight && this.recentChain !== chain.id) practice?.('chain-transfer')
    this.chainFlight = false
    const incoming = clamp(b.vx, -tune.run, tune.run)
    const y = clamp(b.y, chain.bottom, chain.top)
    b.x = b.px = chain.x
    b.y = b.py = y
    b.vx = b.vy = 0
    b.grounded = false
    this.coyote = 0
    this.variableJump = false
    this.zipTime = 0
    this.traversal = { kind: 'chain', chain, approach: incoming, climb: 0 }
    return true
  }

  releaseChain() {
    if (this.traversal.kind !== 'chain') return
    this.recentChain = this.traversal.chain.id
    this.departed.add(this.recentChain)
    this.regrab = tune.chain.regrab
    this.traversal = { kind: 'free' }
  }

  interrupt() {
    this.clearCommands()
    this.variableJump = false
    this.applying = this.healing = 0
    this.releaseChain()
    this.zipTime = 0
    this.chainFlight = false
    this.traversal = { kind: this.b.height < standingHeight ? 'crouch' : 'free' }
    this.current = null
    this.dodge = this.dodgeProtection = this.vaultFollow = this.ran = 0
    this.coyote = 0
  }

  cancelCharge() {
    const a = this.current
    if (a?.kind === 'heavy' && !a.released && phase(a) === 'windup') this.current = null
  }

  update(dt: number, input: Pick<Input, 'down' | 'take'> & Partial<Pick<Input, 'released'>>, solids: readonly Stone[], cue: (type: string) => void,
    practice?: (action: Practice) => void, space?: TraversalSpace) {
    const b = this.b
    this.invulnerable -= dt
    this.regrab -= dt
    this.zipTime -= dt
    this.stun -= dt
    const wasDashing = this.dodge > 0
    this.dodge -= dt
    if (wasDashing && this.dodge <= 0) b.vx = clamp(b.vx, -tune.run, tune.run)
    this.opening=Math.max(0,this.opening-dt)
    this.dodgeProtection -= dt
    this.dodgeCooldown -= dt
    this.landing -= dt
    this.parry -= dt
    if (this.healing && (this.nextTick -= dt) <= 0) {
      this.health = Math.min(maxHealth, this.health + 1)
      this.healing = this.health === maxHealth ? 0 : this.healing - 1
      this.nextTick = recovery.interval
      cue('heal')
    }
    if (this.applying) {
      for (const key of ['jump','dodge','light','heavy','slide']) input.take(key)
      b.vx = 0
      b.vy -= tune.gravity * dt
      move(b, solids, dt)
      if (!b.grounded) this.applying = 0
      else if ((this.applying -= dt) <= 0) {
        this.applying = 0
        this.kit.charges--
        delete this.kit.splitLinen
        this.healing = recovery.ticks
        this.nextTick = recovery.interval
        cue('bandaged')
      }
      return
    }
    const horizontal = Number(input.down('right')) - Number(input.down('left'))
    const buffer = tune.buffer
    this.coyote = b.grounded ? tune.coyote : this.coyote - dt
    this.jumpBuffer = input.take('jump') ? buffer.jump : this.jumpBuffer - dt
    this.dodgeBuffer = input.take('dodge') ? buffer.dodge : this.dodgeBuffer - dt
    this.lightBuffer = input.take('light') ? this.traversal.kind === 'vault' ? buffer.vaultStrike : buffer.light : this.lightBuffer - dt
    this.heavyBuffer = input.take('heavy') ? buffer.heavy : this.heavyBuffer - dt
    this.slideBuffer = input.take('slide') ? buffer.slide : this.slideBuffer - dt
    this.vaultFollow -= dt
    if (b.grounded) {
      this.lastWall = undefined; this.kicked = 0
      this.departed.clear()
      this.chainFlight = false
    }
    this.ran = b.grounded && this.dodge <= 0 && !this.current && horizontal * b.vx >= 5.8 ? this.ran + dt : 0
    const held = input.down('guard')
    this.guarding = held && b.grounded && !this.current && this.stun <= 0 && this.dodge <= 0 && this.traversal.kind === 'free'
    if (this.guarding && !this.guardHeld) this.parry = defense(this.kit).parry
    if (!this.guarding) {
      this.parry = 0
      this.posture = Math.max(0, this.posture - dt * 1.8)
    }
    this.heldBrace=this.guarding&&this.weapon==='spear'?this.heldBrace+dt:0
    this.guardHeld = held
    if (this.mantle) {
      const m = this.mantle
      m.time += dt
      const y = m.start + (m.top - m.start) * Math.min(1, m.time / .17)
      const x = m.outside + (m.inside - m.outside) * Math.min(1, Math.max(0, (m.time - .17) / .11))
      b.px = b.x
      b.py = b.y
      if (!clearTravel(b, b.x, b.y, x, y, solids)) { this.traversal = { kind: 'free' }; return }
      b.x = x
      b.y = y
      if (m.time >= .28) {
        this.traversal = { kind: 'free' }
        b.grounded = true
        b.vx = horizontal === this.facing ? horizontal * tune.mantleExit : 0
        this.landing = .1
        practice?.('mantle')
      }
      return
    }
    const t = this.traversal
    if (t.kind === 'chain') {
      b.px = b.x
      b.py = b.y
      if (this.jumpBuffer > 0) {
        const dropping = input.down('down')
        const side = dropping ? 0 : horizontal
        const rise = dropping ? -.19 : .29
        if (clearTravel(b, b.x, b.y, b.x + side * .5, b.y + rise, solids)) {
          this.releaseChain()
          b.vx = side * (tune.chain.speed + clamp(t.approach * side * .17, -.8, tune.chain.carry))
          b.vy = dropping ? -3.6 : (side ? tune.chain.rise : tune.chain.vertical) + t.climb * .54
          this.chainFlight = !dropping && side !== 0
          this.zipTime = dropping ? 0 : tune.chain.launch
          if (side) { this.facing = side; practice?.('chain-launch') }
          this.jumpBuffer = 0
          cue(dropping ? 'step' : 'chain-launch')
        } else { this.jumpBuffer = 0; return }
      } else if (this.lightBuffer > 0 || this.heavyBuffer > 0) {
        this.releaseChain()
      } else {
        const climb = Number(input.down('up')) - Number(input.down('down'))
        const y = clamp(b.y + climb * dt * tune.chain.climb, t.chain.bottom, t.chain.top)
        t.climb = 0
        if (t.chain.throughBoards ? fits(b,b.x,y,solids) : clearTravel(b, b.x, b.y, b.x, y, solids)) { t.climb = Math.sign(y - b.y); b.y = y }
        return
      }
    }
    if (t.kind === 'vault') {
      t.time += dt
      const { x, y } = vaultPoint(t.path, clamp(t.time / t.path.duration, 0, 1))
      b.px = b.x
      b.py = b.y
      if (!clearTravel(b, b.x, b.y, x, y, solids, space?.occupied) ||
          t.time >= t.path.duration && space && !space.safeLanding(x, y)) {
        this.traversal = { kind: 'free' }
        b.vx = b.vy = 0
        return
      }
      b.x = x
      b.y = y
      if (t.time >= t.path.duration) {
        this.traversal = { kind: 'free' }
        this.vaultFollow = .25
        b.grounded = true
        b.vx = this.facing * clamp(Math.abs(b.vx), tune.vaultExit, tune.run)
        practice?.('vault')
        cue('land')
      }
      return
    }
    if (t.kind === 'kick' && (t.time -= dt) <= 0) this.traversal = { kind: 'free' }
    if (t.kind === 'slide') {
      t.time -= dt
      const jumping = this.jumpBuffer > 0 && t.time <= tune.slide.duration - tune.slide.commit
      if (t.time <= 0 || Math.abs(b.vx) < .7 || !b.grounded || jumping &&
          fits({ ...b, height: standingHeight }, b.x, b.y, solids)) this.traversal = { kind: 'crouch' }
    }
    if (this.traversal.kind === 'crouch') {
      b.height = standingHeight
      if (fits(b, b.x, b.y, solids)) this.traversal = { kind: 'free' }
      else b.height = crouchHeight
    }
    if (this.dropped && b.y < this.dropped.y + this.dropped.h - .08) this.dropped = undefined
    if (this.stun <= 0 && this.dodge <= 0 && this.traversal.kind === 'free') {
      if (!this.current && horizontal) this.facing = horizontal
      if (this.dodgeBuffer > 0 && b.grounded && this.dodgeCooldown <= 0) {
        this.dodge = tune.dash.duration
        this.dodgeDirection = horizontal || this.facing
        this.dodgeBuffer = 0
        this.dodgeCooldown = tune.dash.cooldown
        const a = this.current
        this.dodgeProtection = !a || a.kind === 'heavy' && !a.released ? tune.dash.protection : 0
        this.guarding = false
        this.parry = 0
        cue('step')
      } else if (!this.current && !this.guarding) {
        if (this.slideBuffer > 0 && b.grounded && horizontal * b.vx > 4.3) {
          b.height = crouchHeight
          this.slideBuffer = 0
          this.traversal = { kind: 'slide', time: tune.slide.duration }
          b.vx = horizontal * Math.max(tune.slide.speed, Math.abs(b.vx))
          this.jumpBuffer = 0
          cue('slide')
          practice?.('slide')
        }
        if (this.jumpBuffer > 0 && this.coyote <= 0) {
          const wall = kickWall(b, horizontal, solids)
          const alternate = this.kicked === 1 && wall?.kickLane && wall.kickLane === this.lastWall?.kickLane && wall !== this.lastWall
          if (wall && (this.kicked === 0 || alternate)) {
            this.lastWall = wall
            this.kicked++
            this.traversal = { kind: 'kick', time: tune.kick.lock }
            this.variableJump = false
            this.facing = -horizontal
            b.vx = -horizontal * tune.kick.speed
            b.vy = tune.kick.rise
            this.jumpBuffer = 0
            practice?.('kick')
            cue('step')
          }
        }
        if (this.jumpBuffer > 0 && this.coyote > 0) {
          const oneWay = input.down('down') && solids.find(s => s.oneWay &&
            Math.abs(s.y + s.h - b.y) < .035 && b.x > s.x && b.x < s.x + s.w)
          if (oneWay) { this.dropped = oneWay; b.vy = -2.6; practice?.('drop') }
          else {
            const vault = !input.down('down') && planVault(b, horizontal, solids, space)
            if (vault) {
              this.traversal = { kind: 'vault', path: vault, time: 0 }
              b.grounded = false
              this.coyote = this.jumpBuffer = 0
              cue('step')
              return
            }
            b.vy = tune.jump
            this.variableJump = true
            this.landing = 0
            practice?.('jump')
          }
          b.grounded = false
          this.coyote = this.jumpBuffer = 0
          cue('step')
        }
      }
    }
    const evadeFollow=this.opening>0&&this.weapon==='sword'&&this.lightBuffer>0&&this.dodge>0
    if(evadeFollow) this.lightBuffer=Math.max(this.lightBuffer,this.dodge+.025)
    if((this.opening>0||this.heldBrace>=.35)&&this.lightBuffer>0&&this.heavyBuffer<=0&&
        b.grounded&&!this.current&&this.dodge<=0&&this.stun<=0&&this.traversal.kind==='free') {
      this.guarding=false
      this.parry=0
      this.current=this.strike(this.weapon==='sword'?'running':'follow')
      this.current.technique=this.weapon
      this.opening=this.heldBrace=this.lightBuffer=0
      cue(this.weapon==='mace'?'swing':'swing-'+this.weapon)
    }
    if (!this.current && this.stun <= 0 && !this.guarding && this.traversal.kind === 'free' &&
        (this.heavyBuffer > 0 || this.lightBuffer > 0 && !evadeFollow)) {
      const kind = this.heavyBuffer > 0 ? (b.grounded || this.dodge > 0 ? 'heavy' : 'fall')
        : this.vaultFollow > 0 ? 'vaultStrike' : b.grounded && this.ran >= .145 ? 'running' : 'light'
      this.opening=0
      this.current = this.strike(kind)
      if (kind !== 'heavy') this.dodgeProtection = 0
      this.current.fromChain = kind === 'fall' && this.chainFlight
      this.fallStart = b.y
      this.lightBuffer = this.heavyBuffer = this.vaultFollow = 0
      cue(this.weapon === 'mace' ? 'swing' : 'swing-' + this.weapon)
    }
    let a = this.current
    if (a) {
      const previous = a.time
      a.time += dt
      if (a.kind === 'heavy' && !a.released) {
        if (input.down('heavy') && !(previous > 0 && input.released?.('heavy'))) {
          a.charge = Math.min(.72, a.charge + dt)
          a.time = Math.min(a.time, stats(a).wind - .018)
        } else {
          a.released = true
          this.dodgeProtection = 0
          if (a.charge >= .54) {
            a.kind = 'charge'
            if(this.weapon==='hammer'&&a.charge>=.7) a.technique='hammer'
            a.time = stats(a).wind
            a.dashRelease = this.dodge > 0
          }
        }
      }
      if (a.kind === 'fall' && !a.landed) a.time = Math.min(a.time, stats(a).wind - .0001)
      const next = chainMove(a, this.lightBuffer > 0, this.heavyBuffer > 0 && b.grounded)
      if (next) {
        this.current = a = this.strike(next)
        this.lightBuffer = this.heavyBuffer = 0
        cue(this.weapon === 'mace' ? 'swing' : 'swing-' + this.weapon)
      } else if (finished(a)) this.current = null
      if (a.kind !== 'fall' && phase(a) === 'active' && previous < stats(a).wind) cue('whoosh')
      if (previous < stats(a).wind + stats(a).active && phase(a) === 'recovery' && !a.hit.size) cue('miss')
    }
    if (this.dodge > 0) {
      const stride = this.dodgeDirection * (a?.weapon === 'hammer' ? tune.dash.hammer : tune.dash.speed)
      b.vx = a?.kind === 'running' && space ? space.stopRush(b, stride * dt) / dt : stride
    }
    else if (this.stun > 0) b.vx = approach(b.vx, 0, 18 * dt)
    else if (this.traversal.kind === 'slide') b.vx = approach(b.vx, this.facing * tune.slide.end, tune.slide.brake * dt)
    else if (this.traversal.kind === 'kick') { /* Keep the initial push before restoring air control. */ }
    else if(a?.technique==='spear'&&phase(a)!=='recovery') b.vx=0
    else if (a?.kind === 'running') {
      const stride = !b.grounded || phase(a) === 'recovery' ? approach(b.vx, 0, 42 * dt) : this.facing * (phase(a) === 'active' ? 7.4 : 6.1)
      b.vx = space ? space.stopRush(b, stride * dt) / dt : stride
    } else if (a?.kind === 'fall') b.vx = approach(b.vx, a.landed ? 0 : horizontal * 3, (a.landed ? 48 : 30) * dt)
    else if (this.zipTime > 0 && !b.grounded) {
      if (horizontal) b.vx = approach(b.vx, horizontal * tune.air, tune.chain.steer * dt)
    }
    else {
      // Return some steering in recovery without shortening the attack.
      const weaponSpeed = weapons[this.weapon].speed
      const attackSpeed = this.current && phase(this.current) === 'recovery'
        ? weaponSpeed + (tune.run - weaponSpeed) * .32 : weaponSpeed
      const speed = this.traversal.kind === 'crouch' ? 2.8 : this.guarding ? defense(this.kit).speed :
        this.current ? (b.grounded ? attackSpeed : 4.8) : b.grounded ? tune.run : tune.air
      const acceleration = b.grounded
        ? !horizontal ? tune.brake : b.vx * horizontal < 0 ? tune.reverse : tune.accelerate
        : !horizontal ? tune.airBrake : Math.abs(b.vy) < 2 ? tune.apexSteer : tune.steer
      b.vx = approach(b.vx, horizontal * speed, acceleration * dt)
    }
    if (this.variableJump && (!input.down('jump') || input.released?.('jump')) && b.vy > tune.cut)
      b.vy = approach(b.vy, tune.cut, tune.cutRate * dt)
    if (b.vy <= 0) this.variableJump = false
    const gravity = b.vy < 0 ? tune.descent : tune.gravity
    b.vy = Math.max(-tune.terminal, b.vy - gravity * dt)
    if (a?.kind === 'fall' && !a.landed && a.time + dt >= stats(a).wind) b.vy = Math.min(b.vy, -15)
    const wasGrounded = b.grounded
    const fallSpeed = b.vy
    move(b, solids, dt, this.dropped)
    if ((this.traversal.kind === 'slide' || this.traversal.kind === 'crouch') && b.grounded && b.x !== b.px) {
      const side = Math.sign(b.x - b.px)
      if (solids.some(s => {
        if (s.traversal !== 'slide' || s.y < b.y + crouchHeight || s.y >= b.y + standingHeight) return false
        const edge = side > 0 ? s.x + s.w + b.width / 2 : s.x - b.width / 2
        return (b.px - edge) * side < 0 && (b.x - edge) * side >= 0
      })) practice?.('slide-through')
    }
    if (!b.grounded && this.traversal.kind === 'free' && this.stun <= 0 && !this.current && this.dodge <= 0 && !this.dropped &&
        horizontal && b.vy <= 3 && b.vy > -12) {
      const contact = ledge(b, horizontal, solids)
      if (contact) {
        this.facing = horizontal
        this.traversal = { kind: 'mantle', ...contact, start: b.y, time: 0 }
        b.vx = b.vy = 0
        this.jumpBuffer = this.coyote = 0
        cue('step')
      }
    }
    if (b.grounded && !wasGrounded && fallSpeed < -3) { this.landing = clamp(-fallSpeed * .014, .085, .2); cue('land') }
    if (b.grounded && a?.kind === 'fall' && !a.landed) {
      a.landed = true
      a.time = stats(a).wind
      a.fallDrop = Math.max(0, this.fallStart - b.y)
      practice?.('fall')
      cue('slam')
    }
  }

  defend(kind: Move, sourceX: number): Defense {
    if(this.dodgeProtection>0&&this.invulnerable<=0&&!this.current&&this.weapon==='sword') this.opening=.55
    if (this.invulnerable > 0 || this.dodgeProtection > 0 || this.health <= 0) return 'miss'
    const front = (sourceX - this.b.x) * this.facing > .035
    if (front && this.guarding && this.parry > 0 && parryable(kind)) {
      this.parry = 0
      if(this.weapon==='mace') this.opening=.55
      this.posture = Math.max(0, this.posture - 1)
      return 'parry'
    }
    const two = weapons[this.weapon].two || !this.kit.shield
    const covered = guardable(kind) ? !(two && kind === 'bolt' || !two && shield(this.kit.shield) === 'buckler' && kind === 'sweep')
      : kind === 'rush' && !two && shield(this.kit.shield) === 'tower'
    if (front && this.guarding && covered) {
      const strain = kind === 'rush' ? 3.2 : kind === 'thrust' || kind === 'counter' ? 1.7 : 1.25
      const planted=!two && this.kit.shield==='heater:gate' && this.b.grounded && Math.abs(this.b.vx)<.1
      this.posture += strain * (planted?.72:defense(this.kit).cost)
      if (this.posture < guardCapacity) {
        this.b.vx = -this.facing * 3.2
        this.invulnerable = .12
        return 'block'
      }
      this.guarding = false
      this.posture = 0
      this.stun = .64
      this.invulnerable = .3
      this.b.vx = -this.facing * 4
      return 'break'
    }
    if (this.practiceInvulnerable) return 'miss'
    this.health = Math.max(0, this.health - moves[kind].damage)
    this.invulnerable = .77
    this.stun = .26
    this.interrupt()
    this.b.vx = (Math.sign(this.b.x - sourceX) || -this.facing) * (kind === 'hook' ? -6.4 : 6)
    this.b.vy = kind === 'hook' ? 1 : 2.3
    return 'hurt'
  }
}
