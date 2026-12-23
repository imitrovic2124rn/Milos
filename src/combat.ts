import { fittings,type Weapon } from './kit'
import { clearLine, groundAhead, overlaps, type Body } from './collision'
import type { Stone } from './level'

export const moves = {
  light: { wind: .16, active: .12, recover: .25, reach: 2.55, damage: 1 },
  follow: { wind: .12, active: .13, recover: .34, reach: 2.72, damage: 1 },
  running: { wind: .19, active: .12, recover: .43, reach: 2.55, damage: 1 },
  vaultStrike: { wind: .14, active: .12, recover: .36, reach: 2.66, damage: 1 },
  heavy: { wind: .44, active: .15, recover: .44, reach: 3.1, damage: 3 },
  charge: { wind: .44, active: .17, recover: .57, reach: 3.22, damage: 4 },
  fall: { wind: .19, active: .12, recover: .42, reach: 2.5, damage: 2 },
  slash: { wind: .43, active: .13, recover: .77, reach: 2.65, damage: 1 },
  thrust: { wind: .55, active: .14, recover: .85, reach: 4.6, damage: 1 },
  bolt: { wind: .72, active: .09, recover: 1.54, reach: 14, damage: 1 },
  hook: { wind: .68, active: .16, recover: .79, reach: 3.75, damage: 1 },
  censer: { wind: .91, active: .12, recover: 1.17, reach: 4.1, damage: 1 },
  duel: { wind: .36, active: .14, recover: .81, reach: 3.04, damage: 1 },
  cleave: { wind: .85, active: .19, recover: 1.13, reach: 3.62, damage: 2 },
  rush: { wind: .61, active: .35, recover: .94, reach: 1.85, damage: 1 },
  airThrust: { wind: .46, active: .13, recover: .74, reach: 3.1, damage: 1 },
  sweep: { wind: .48, active: .15, recover: .91, reach: 3.57, damage: 1 },
  slam: { wind: .83, active: .13, recover: 1.26, reach: 2.9, damage: 2 },
  counter: { wind: .64, active: .15, recover: .86, reach: 3.46, damage: 1 },
}
export type Move = keyof typeof moves
// Times are seconds on the shared simulation timeline, including the rig.
type Timing = typeof moves.light
const timing = (wind: number, active: number, recover: number, reach: number, damage: number): Timing =>
  ({wind, active, recover, reach, damage})
const forms: Partial<Record<Weapon, Partial<Record<Move, Timing>>>> = {
  sword: {
    light: timing(.101,.102,.183,2.62,1), follow: timing(.086,.106,.239,2.8,1),
    running: timing(.14,.115,.292,2.88,1), vaultStrike: timing(.118,.11,.258,2.74,1),
    heavy: timing(.32,.123,.38,3.09,2), charge: timing(.32,.14,.43,3.32,3),
    fall: timing(.14,.1,.31,2.07,2),
  },
  spear: {
    light: timing(.198,.113,.324,3.82,1), follow: timing(.171,.124,.407,4.04,1),
    running: timing(.214,.14,.496,4.16,2), vaultStrike: timing(.161,.135,.42,3.61,1),
    heavy: timing(.434,.145,.518,4.15,2), charge: timing(.434,.164,.62,4.51,3),
    fall: timing(.182,.133,.456,1.72,3),
  },
  hammer: {
    light: timing(.289,.156,.495,2.66,2), follow: timing(.30,.15,.56,2.83,2),
    running: timing(.32,.162,.582,2.93,2), vaultStrike: timing(.253,.135,.513,2.9,2),
    heavy: timing(.538,.174,.715,3.02,4), charge: timing(.538,.185,.867,3.19,5),
    fall: timing(.233,.163,.64,2.82,3),
  },
}
export const timingFor = (kind: Move, weapon?: Weapon) => (weapon && forms[weapon]?.[kind]) || moves[kind]
const techniqueTiming = {
  mace: timing(.106,.118,.39,2.55,2),
  sword: timing(.135,.12,.4,2.88,2),
  spear: timing(.11,.155,.53,3.82,1),
  hammer: timing(.538,.185,.94,3.19,5),
}
const baseStats = (a: Attack) => a.technique ? techniqueTiming[a.technique] : a.wave ? { ...moves.slam, reach: a.wave, wind: 1.04, recover: 1.44 } : timingFor(a.kind, a.weapon)
export function stats(a:Attack) {
  const base=baseStats(a)
  const mod=a.piece&&fittings[a.piece]
  if(a.piece==='spear:river'&&a.technique==='spear')return {...base,reach:base.reach+.38,recover:base.recover+fittings[a.piece].recovery}
  if(a.embedded)return {...base,recover:base.recover+.52}
  return mod?{...base,recover:base.recover+mod.recovery}:base
}
export interface Attack {
  embedded?:boolean
  connected?:boolean
  steadied?:boolean
  piece?:string
  technique?:Weapon
  wave?: number
  weapon?: Weapon
  kind: Move
  time: number
  hit: Set<Body>
  landed: boolean
  charge: number
  released?: boolean
  dashRelease?: boolean
  fallDrop?: number
  fromChain?: boolean
  aim?: number
}
export function attack(kind: Move, weapon?: Weapon): Attack { return { kind, weapon, time: 0, hit: new Set(), landed: false, charge: 0 } }
export const lightMove = (kind: Move) => kind === 'light' || kind === 'follow' || kind === 'running' || kind === 'vaultStrike'
export const guardPressure = (kind:Move, strain:number) => (lightMove(kind) ? .6 : kind==='charge' ? 3.1 : 2) * strain
export const attackDamage = (a: Attack) => stats(a).damage + (a.kind === 'fall' && a.landed && (a.fallDrop ?? 0) >= 3.5 ? 1 : 0)
export const overheadMove = (kind: Move) => kind === 'heavy' || kind === 'charge' || kind === 'fall' || kind === 'cleave' || kind === 'censer' || kind === 'slam'
export const parryable = (kind: Move) => kind !== 'cleave' && kind !== 'censer' && kind !== 'slam'
export const guardable = (kind: Move) => kind !== 'hook' && kind !== 'rush' && parryable(kind)
export const spearMove = (kind: Move) => kind === 'thrust' || kind === 'airThrust' || kind === 'sweep'

export function slamReach(origin: Body, facing: number, solids: readonly Stone[], reachLimit = moves.slam.reach) {
  let reach = 0
  for (let d = .25; d <= reachLimit; d += .25) {
    const x = origin.x + d * facing
    if (!groundAhead(x, origin.y, solids) || !clearLine(origin.x, origin.y + .23, x, origin.y + .23, solids)) break
    reach = d
  }
  return reach
}
export function phase(a: Attack) {
  const m = stats(a)
  if (a.time < m.wind) return 'windup'
  if (a.time < m.wind + m.active) return 'active'
  return 'recovery'
}
export function finished(a: Attack) {
  const m = stats(a)
  return a.time >= m.wind + m.active + m.recover
}
export function chainMove(a: Attack, light: boolean, heavy: boolean): Move | undefined {
  if(a.technique) return
  if (phase(a) !== 'recovery' || finished(a)) return
  const m = stats(a)
  const elapsed = a.time - m.wind - m.active
  if (a.kind === 'light' && elapsed > m.recover * .32 && light) return 'follow'
  if (a.kind === 'follow' && elapsed > m.recover * .647 && heavy) return 'heavy'
}
export function volume(kind: Move, origin: Body, facing: number, weapon?: Weapon, wave?: number) {
  const m = timingFor(kind, weapon)
  const point = weapon === 'spear' && kind !== 'fall'
  const precise = point || weapon === 'sword' && (kind === 'heavy' || kind === 'charge')
  const from = origin.x + facing * (point ? 1.31 : -.28)
  const to = origin.x + facing * (wave ?? m.reach)
  const left = kind === 'fall' ? origin.x - m.reach : Math.min(from, to)
  const right = kind === 'fall' ? origin.x + m.reach : Math.max(from, to)
  const low = origin.y + (kind === 'airThrust' ? 1.58 : kind === 'thrust' ? .56 : -.18)
  const high = origin.y + (kind === 'airThrust' ? 3.92 : kind === 'thrust' ? 1.12 :
    kind === 'fall' || kind === 'sweep' ? 1.05 : kind === 'slam' ? .43 : kind === 'rush' ? 1.56 : 2.25)
  return precise ? { left, right, low: origin.y + .71, high: origin.y + 1.39 } : { left, right, low, high }
}
export function strike(a: Attack, origin: Body, facing: number, target: Body, solids: readonly Stone[]) {
  if (phase(a) !== 'active' || a.hit.has(target) || a.kind === 'fall' && !a.landed) return false
  const { left, right, low, high } = volume(a.kind, origin, facing, a.weapon, a.wave??(a.technique?stats(a).reach:undefined))
  if (!overlaps(left, right, target.x - target.width / 2, target.x + target.width / 2)) return false
  if (!overlaps(low, high, target.y, target.y + target.height)) return false
  if(a.technique==='sword'&&!overlaps(origin.y+.71,origin.y+1.39,target.y,target.y+target.height)) return false
  if (a.kind === 'slam') {
    const distance = (target.x - origin.x) * facing
    if (!origin.grounded || !target.grounded || Math.abs(target.y - origin.y) > .18 ||
        distance < 0 || distance > slamReach(origin, facing, solids, a.wave)) return false
  }
  const originY = origin.y + (a.kind === 'airThrust' ? 1.64 : .75)
  if (!clearLine(origin.x, originY, target.x, target.y + .75, solids)) return false
  a.hit.add(target)
  return true
}

export function movingStrike(a: Attack, origin: Body, facing: number, target: Body, solids: readonly Stone[], dashing: boolean) {
  if (phase(a) !== 'active' || a.hit.has(target)) return
  if (dashing && origin.x !== origin.px) {
    const dx = origin.x - origin.px
    // Check along the collision-resolved horizontal leg before testing the final pose.
    const steps = Math.ceil(Math.abs(dx) / .055)
    const position = { ...origin, y: origin.py }
    for (let i = 0; i < steps; i++) {
      position.x = origin.px + dx * i / steps
      if (strike(a, position, facing, target, solids)) return position.x
    }
  }
  return strike(a, origin, facing, target, solids) ? origin.x : undefined
}

// A strong contact can cut through ordinary poise in the middle of
// these preparations. The defense symbols and active frames stay intact.
export function vulnerableWind(a:Attack|null){
  if(!a || !['bolt','censer','slam'].includes(a.kind))return false
  const t=a.time/stats(a).wind
  return t>=.28&&t<.84
}
