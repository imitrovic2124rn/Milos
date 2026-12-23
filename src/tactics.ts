import { clearLine, groundAhead, type Body } from './collision'
import type { Faction, HangingLoad, Point } from './campaign'
import type { Stone } from './level'

export type Noise = 'step' | 'impact' | 'bell'

export function hears(faction: Faction, body: Point, sound: Point, kind: Noise, solids: readonly Stone[]) {
  const range = kind === 'bell' ? 11.5 : faction === 'lamp' ? kind === 'impact' ? 8 : 4 : kind === 'impact' ? 3.8 : 0
  return range > 0 && Math.abs(body.y - sound.y) < (kind === 'bell' ? 2.7 : 1.7) &&
    Math.hypot(body.x - sound.x, body.y - sound.y) < range &&
    clearLine(body.x, body.y + 1, sound.x, sound.y + 1, solids)
}

export function reachableCue(from: Point, to: number, solids: readonly Stone[]) {
  const direction = Math.sign(to - from.x)
  let last = from.x
  const segments = Math.ceil(Math.abs(to - from.x) / .4)
  for (let i = 1; i <= segments; i++) {
    const x = from.x + direction * Math.min(i * .4, Math.abs(to - from.x))
    if (!groundAhead(x, from.y, solids) || !clearLine(last, from.y + .92, x, from.y + .92, solids)) break
    last = x
  }
  return last
}

export function loadHeight(load: HangingLoad, age: number) {
  const falling = Math.max(0, age - .28)
  return Math.max(load.y, load.start - 17 * falling * falling)
}

export function loadTouches(load: HangingLoad, body: Body, solids: readonly Stone[]) {
  return Math.abs(body.x - load.x) < (load.width + body.width) / 2 &&
    body.y >= load.y - .3 && body.y <= load.y + 2.25 &&
    clearLine(load.x, load.y + .88, body.x, body.y + .88, solids)
}
