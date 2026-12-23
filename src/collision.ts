import type { Stone } from './level'

export interface Body {
  x: number
  y: number
  px: number
  py: number
  vx: number
  vy: number
  width: number
  height: number
  grounded: boolean
}
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const approach = (n: number, goal: number, amount: number) =>
  n < goal ? Math.min(n + amount, goal) : Math.max(n - amount, goal)
export const overlaps = (a: number, b: number, c: number, d: number) => a < d - 0.0001 && b > c + 0.0001

export function body(x: number, y: number, width: number, height: number): Body {
  return { x, y, px: x, py: y, vx: 0, vy: 0, width, height, grounded: false }
}

const stepHeight = .12

// Shared by navigation and motion. Never lift through a low overhang.
export function stepFloor(b: Body, x: number, solids: readonly Stone[]) {
  let top = b.y
  const half = b.width / 2
  for (const s of solids) {
    if (s.oneWay || s.kind === 'wall' || s.traversal ||
        !overlaps(x - half, x + half, s.x, s.x + s.w)) continue
    const height = s.y + s.h
    if (height > top && height <= b.y + stepHeight) top = height
  }
  return top > b.y && fits(b, b.x, top, solids) && fits(b, x, top, solids) ? top : b.y
}

export function move(b: Body, solids: readonly Stone[], dt: number, ignore?: Stone) {
  b.px = b.x
  b.py = b.y
  const half = b.width / 2
  let x = b.x + b.vx * dt
  const walking = b.grounded && b.vy <= 0 && b.vy >= -1 && !ignore
  if (walking && b.vx) b.y = stepFloor(b, x, solids)
  for (const s of solids) {
    if (s.oneWay || !overlaps(b.y, b.y + b.height, s.y, s.y + s.h)) continue
    if (b.vx > 0 && b.x + half <= s.x + 0.0001 && x + half > s.x) x = Math.min(x, s.x - half)
    if (b.vx < 0 && b.x - half >= s.x + s.w - 0.0001 && x - half < s.x + s.w) x = Math.max(x, s.x + s.w + half)
  }
  if (Math.abs(x - (b.x + b.vx * dt)) > 0.00001) b.vx = 0
  b.x = x
  const intendedY = b.y + b.vy * dt
  let y = intendedY
  let support = -Infinity
  b.grounded = false
  for (const s of solids) {
    if (s === ignore || s.oneWay && b.vy > 0) continue
    if (!overlaps(x - half, x + half, s.x, s.x + s.w)) continue
    const top = s.y + s.h
    if (walking && b.y >= top && b.y - top <= stepHeight) support = Math.max(support, top)
    if (b.vy <= 0 && b.y >= top - 0.0001 && y <= top) {
      y = top
      b.grounded = true
    }
    if (b.vy > 0 && b.y + b.height <= s.y + 0.0001 && y + b.height > s.y) y = s.y - b.height
  }
  if (!b.grounded && support > -Infinity && fits(b, x, support, solids)) {
    y = support
    b.grounded = true
  }
  if (b.grounded || Math.abs(y - intendedY) > 0.00001) b.vy = 0
  b.y = y
}

export function groundAhead(x: number, y: number, solids: readonly Stone[]) {
  return solids.some(s => x > s.x && x < s.x + s.w && Math.abs(s.y + s.h - y) < 0.18)
}

export function clearLine(ax: number, ay: number, bx: number, by: number, solids: readonly Stone[]) {
  const dx = bx - ax
  const dy = by - ay
  return !solids.some(s => {
    if (!dx && (ax <= s.x || ax >= s.x + s.w)) return false
    if (!dy && (ay <= s.y || ay >= s.y + s.h)) return false
    const xEnter = dx ? (s.x + (dx < 0 ? s.w : 0) - ax) / dx : -Infinity
    const xExit = dx ? (s.x + (dx > 0 ? s.w : 0) - ax) / dx : Infinity
    const yEnter = dy ? (s.y + (dy < 0 ? s.h : 0) - ay) / dy : -Infinity
    const yExit = dy ? (s.y + (dy > 0 ? s.h : 0) - ay) / dy : Infinity
    return Math.max(0, xEnter, yEnter) < Math.min(1, xExit, yExit)
  })
}

export function fits(b: Body, x: number, y: number, solids: readonly Stone[], ignore?: Stone) {
  return solids.every(s => s === ignore || s.oneWay ||
    !overlaps(x - b.width / 2, x + b.width / 2, s.x, s.x + s.w) ||
    !overlaps(y, y + b.height, s.y, s.y + s.h))
}

export function ledge(b: Body, facing: number, solids: readonly Stone[]) {
  const half = b.width / 2
  for (const s of solids) {
    if (s.oneWay || s.w < b.width + .14) continue
    const edge = facing > 0 ? s.x : s.x + s.w
    const top = s.y + s.h
    const reach = (edge - b.x) * facing - half
    const height = top - b.y
    if (reach < -.015 || reach > .25 || height < .46 || height > 1.86) continue
    const outside = edge - facing * (half + .025)
    const inside = edge + facing * (half + .17)
    if (fits(b, outside, b.y, solids) && fits(b, outside, top, solids) &&
        fits(b, inside, top, solids) && clearLine(outside, b.y + b.height, outside, top + b.height, solids)) {
      return { outside, inside, top }
    }
  }
}

export function carry(b: Body, platform: Stone, delta: number, solids: readonly Stone[]) {
  const top = platform.y + platform.h
  if (!b.grounded || Math.abs(b.y - top) > .035 ||
      !overlaps(b.x - b.width / 2, b.x + b.width / 2, platform.x, platform.x + platform.w)) return true
  if (!fits(b, b.x, b.y + delta, solids, platform)) return false
  b.y += delta
  b.py += delta
  return true
}
