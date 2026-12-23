import { groundAhead, type Body } from './collision'
import type { Stone } from './level'

export function overlooksDrop(body: Body, solids: readonly Stone[]) {
  if (!body.grounded || Math.abs(body.vx) > 2.1) return false
  return [-1, 1].some(direction => {
    const edge = body.x + direction * .8
    const gap = body.x + direction * 1.65
    return groundAhead(edge, body.y, solids) && !groundAhead(gap, body.y, solids) &&
      solids.some(s => gap > s.x && gap < s.x + s.w && s.y + s.h < body.y - 1.5 && s.y + s.h > body.y - 12)
  })
}

export function landingBias(body: Body, solids: readonly Stone[]) {
  if (body.grounded || body.vy > -4.2) return 0
  const next = body.x + body.vx * .18
  return solids.some(s => next > s.x && next < s.x + s.w && s.y + s.h < body.y - 1.25 && s.y + s.h > body.y - 9) ? 1.25 : 0
}
