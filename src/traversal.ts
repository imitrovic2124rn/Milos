import { fits, groundAhead, overlaps, type Body } from './collision'
import type { Stone, TraversalChain } from './level'

export interface TraversalSpace {
  chains: readonly TraversalChain[]
  occupied(x: number, y: number, body: Body): boolean
  safeLanding(x: number, y: number): boolean
  stopRush(body: Body, dx: number): number
}

export interface VaultPath { start: number; end: number; floor: number; rise: number; duration: number }

export function clearTravel(b: Body, x: number, y: number, nextX: number, nextY: number, solids: readonly Stone[],
  occupied?: TraversalSpace['occupied']) {
  const steps = Math.max(1, Math.ceil(Math.hypot(nextX - x, nextY - y) / .1))
  for (let i = 1; i <= steps; i++) {
    const sx = x + (nextX - x) * i / steps
    const sy = y + (nextY - y) * i / steps
    if (!fits(b, sx, sy, solids) || occupied?.(sx, sy, b)) return false
    if (sy < y && solids.some(s => s.oneWay && y >= s.y + s.h - .0001 && sy < s.y + s.h - .0001 &&
      overlaps(sx - b.width / 2, sx + b.width / 2, s.x, s.x + s.w))) return false
  }
  return true
}

export function planVault(b: Body, direction: number, solids: readonly Stone[], space?: TraversalSpace): VaultPath | undefined {
  if (!direction || !b.grounded || b.vx * direction < 4.2) return
  for (const s of solids) {
    if (s.traversal !== 'vault' || s.oneWay || s.kind === 'wall' || s.w > 1.35) continue
    const near = direction > 0 ? s.x : s.x + s.w
    const reach = (near - b.x) * direction - b.width / 2
    const rise = s.y + s.h - b.y
    if (rise < .23 || rise > .92 || reach < -.01 || reach > .82) continue
    const end = near + direction * (s.w + b.width / 2 + .53)
    const top = b.y + rise + .12
    if (!groundAhead(end - b.width * .43, b.y, solids) || !groundAhead(end + b.width * .43, b.y, solids) ||
        space && !space.safeLanding(end, b.y)) continue
    if (clearTravel(b, b.x, b.y, b.x, top, solids, space?.occupied) &&
        clearTravel(b, b.x, top, end, top, solids, space?.occupied) &&
        clearTravel(b, end, top, end, b.y, solids, space?.occupied)) {
      return { start: b.x, end, floor: b.y, rise: rise + .12, duration: .29 + Math.abs(end - b.x) * .049 }
    }
  }
}

export function vaultPoint(path: VaultPath, t: number) {
  const x = path.start + (path.end - path.start) * Math.min(1, Math.max(0, (t - .22) / .59))
  const lift = Math.min(1, t / .22, (1 - t) / .19)
  return { x, y: path.floor + Math.max(0, lift) * path.rise }
}

export function kickWall(b: Body, direction: number, solids: readonly Stone[]) {
  if (!direction || b.grounded || b.vy > 4) return
  const wall = solids.find(s => {
    if (s.traversal !== 'kick' || s.oneWay) return false
    const edge = direction > 0 ? s.x : s.x + s.w
    const reach = (edge - b.x) * direction - b.width / 2
    return reach >= -.015 && reach <= .095 && b.y + .34 >= s.y && b.y + 1.55 <= s.y + s.h
  })
  return wall && clearTravel(b, b.x, b.y, b.x - direction * .54, b.y + .34, solids) ? wall : undefined
}
