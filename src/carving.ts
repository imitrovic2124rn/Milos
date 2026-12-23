import * as T from 'three'

export type Place = (mat: T.Material, x: number, y: number, z: number, w: number, h: number,
  d: number, geometry?: T.BufferGeometry, angle?: number) => void

// A small linear-light relief mask. Each block owns its UVs, so the worn
// lip and dark mortar stay put when the camera or the light moves.
function mask(sample: (x: number, y: number) => number) {
  const n = 64
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const value = Math.round(255 * T.MathUtils.clamp(sample((i % n + .5) / n, (Math.floor(i / n) + .5) / n), 0, 1))
    data.set([value, value, value, 255], i * 4)
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export const limestone = mask((x, y) => {
  const edge = Math.min(x * 2, 2 - x * 2, y)
  const strata = Math.sin(19 * y + Math.sin(x * 6) + .3 * Math.cos(14 * x))
  const nick = Math.sin(41 * x) * .013 + Math.cos(77 * x) * .008
  if (edge < .039 + nick) return .25
  if (y > .916 + nick || x < .064 + nick) return 1
  return .34 + .36 * y + .07 * strata + .1 * Math.sin(x * 6 + y)
})
export const oak = mask((x, y) => {
  const grain = Math.sin(53 * x + Math.cos(y * 7 + x * 4))
  return .59 + grain * .17 + .13 * Math.sin(x * 17 + y)
})
const pool = mask((x, y) => Math.max(0, 1 - Math.hypot(x - .5, y - .5) * 2) ** 3)
export const firelight = new T.MeshBasicMaterial({
  color: 0xff8b39, map: pool, fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
})
const plane = new T.PlaneGeometry()
const shaft = new T.CylinderGeometry(1, 1, 1, 8)
const bowl = new T.CylinderGeometry(1, .48, 1, 10)
const flame = new T.OctahedronGeometry()
const annulus = new T.TorusGeometry(1, .078, 5, 28)
const clay = new T.LatheGeometry([[0,0],[.22,0],[.34,.28],[.31,.47],[.15,.61],[.19,.68],[.12,.69]]
  .map(([x,y]) => new T.Vector2(x, y)), 10)
const soot = new T.MeshLambertMaterial({color: 0x25241f})
const core = new T.MeshBasicMaterial({color: 0xffdb88})
const coal = new T.MeshBasicMaterial({color: 0xe5762b})
const recess = new T.MeshLambertMaterial({color: 0x282821})
const panes = [0x72634a, 0x877557, 0x5e7061, 0x77614d].map(color => new T.MeshBasicMaterial({color}))

export function brazier(place: Place, bronze: T.Material, x: number, y: number, z: number) {
  place(soot, x, y - .85, z, .098, 1.27, .104, shaft)
  place(bronze, x, y - 1.42, z, .278, .25, .268, bowl, Math.PI)
  place(bronze, x, y - .254, z, .36, .27, .33, bowl)
  place(soot, x, y - .129, z, .388, .078, .35, shaft)
  place(coal, x - .056, y + .104, z, .189, .383, .135, flame, -.24)
  place(core, x + .059, y + .014, z + .118, .137, .254, .095, flame, .21)
  place(firelight, x, y + .15, z + .26, 4.5, 4.7, 1, plane)
}

export function sconce(place: Place, bronze: T.Material, x: number, y: number, z: number) {
  place(bronze, x, y + .287, z, .248, .196, .218, bowl, Math.PI)
  place(bronze, x, y - .195, z, .225, .086, .217, shaft)
  for (const side of [-1, 1]) place(soot, x + side * .143, y, z + .12, .053, .39, .086)
  place(firelight, x, y, z + .24, 3.72, 4.13, 1, plane)
}

// ExtrudeGeometry normally leaves the front face in metre coordinates.
// Fit the wear mask to each voussoir instead of clamping along its edges.
export function voussoir(profile: T.Shape, depth: number, damaged: boolean) {
  const points = profile.getPoints()
  if (damaged) {
    const tip = points[1]
    points.splice(1, 1, tip.clone().lerp(points[0], .21), tip.clone().lerp(points[2], .37))
  }
  const block = new T.ExtrudeGeometry(new T.Shape(points), { depth, bevelEnabled: false })
  block.computeBoundingBox()
  const { min, max } = block.boundingBox!
  const { position, uv } = block.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (position.getX(i) - min.x) / (max.x - min.x), (position.getY(i) - min.y) / (max.y - min.y))
  }
  return block
}

// Clustered shafts, springers and a continuous inner moulding. The rib
// follows the same rise function as the individual arch stones.
export function order(place: Place, stone: T.Material[], x: number, y: number, z: number,
  r: number, rise: number, leg: number, thickness: number, pointed = false) {
  const t = thickness
  for (const side of [-1, 1]) {
    const cx = x + side * (r + t * .5)
    for (const k of [-1, 0, 1])
      place(k ? stone[1] : stone[2], cx + k * t * .32, y - leg / 2, z, t * .177, leg, .21, shaft)
    for (const [dy, width, height] of [[-.46, .56, .32], [-.28,.71,.125],[-.107,.84,.17],[.067,.91,.112],[-leg+.32,.7,.28],[-leg+.115,.86,.24]])
      place(stone[dy === -.107 ? 1 : 2], cx, y + dy, z, t * width, height, .364, shaft)
  }
  const rib = new T.Shape()
  for (const outer of [false, true]) for (let i = 0; i <= 30; i++) {
    const a = Math.PI * (outer ? 30 - i : i) / 30
    const h = Math.sin(a)
    const d = outer ? .074 : -.089
    const u = (r + d) * Math.cos(a), v = (rise + d) * h * (pointed ? .8 + h * .2 : 1)
    if (!outer && !i) rib.moveTo(u, v)
    else rib.lineTo(u, v)
  }
  const moulding = new T.ExtrudeGeometry(rib, {depth:.143, bevelEnabled:false})
  place(stone[2], x, y, z - .21, 1, 1, 1, moulding)
  moulding.dispose()
  place(stone[2], x, y + rise + t * .39, z, t * .59, t * 1.49, .24, bowl)
  place(stone[0], x, y + rise + t * .39, z + .29, .23, .23, .13, undefined, Math.PI / 4)
}

const lancet = new T.Shape()
lancet.moveTo(-.36, 0)
lancet.lineTo(-.36, 1.71)
lancet.quadraticCurveTo(-.33, 2.22, 0, 2.47)
lancet.quadraticCurveTo(.33, 2.22, .36, 1.71)
lancet.lineTo(.36, 0)
const light = new T.ShapeGeometry(lancet)

export function tracery(place: Place, stone: T.Material[], x: number, y: number, z: number, region: number) {
  // A recessed bay connects the window sill to the masonry below it.
  place(recess, x, y - 1.66, z - .45, 4.43, 14.6, .56)
  for (const side of [-1,1]) {
    place(stone[0], x + side * 2.176, y - 1.66, z - .125, .357, 14.6, .48)
    for (const dy of [-3.2, -.42, 2.7, 5.42])
      place(stone[1], x + side * 2.176, y + dy, z + .084, .51, .238, .46)
  }
  const glass = panes[region % panes.length]
  for (const i of [-1, 0, 1]) {
    const h = i ? .86 : 1.14
    const cx = x + i * 1.04
    place(stone[1], cx, y - .09, z, 1.42, h + .17, 1, light)
    place(soot, cx, y, z + .04, 1.22, h + .057, 1, light)
    place(glass, cx, y, z + .08, .83, h, 1, light)
    place(soot, cx, y + 1.134 * h, z + .112, .07, 2.33 * h, .04)
    for (const j of [1, 2, 3]) place(soot, cx, y + j * .542 * h, z + .125, .66, .071, .042)
  }
  place(stone[1], x, y - .163, z, 3.69, .252, .737)
  place(stone[2], x, y - .04, z, 3.94, .099, .863)
  const cy = y + 3.98
  place(stone[2], x, cy, z, .947, .947, 1, annulus)
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI * .25
    place(glass, x + Math.cos(a) * .566, cy + Math.sin(a) * .566, z, .317, .16, .073, flame, a)
  }
  place(stone[2], x, cy, z, .223, .223, .45, annulus)
}

export function vessels(place: Place, rust: T.Material, x: number, y: number) {
  for (const side of [0, 1]) {
    const scale = side ? .72 : 1.18
    place(rust, x + side * .61, y, -1.75, scale, scale, scale, clay)
    place(soot, x + side * .61, y + .542 * scale, -1.75, .245 * scale, .065, .25 * scale, shaft)
  }
}
