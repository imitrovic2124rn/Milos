import * as T from 'three'

// Side-view patterns are cut in the rig's XY plane. Constant geometries are
// shared across spawns, just like the unit box used by the animation rig.
function cut(points: number[], thickness: number, bevel = .014) {
  const outline = new T.Shape()
  outline.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) outline.lineTo(points[i], points[i + 1])
  outline.closePath()
  return new T.ExtrudeGeometry(outline, {
    depth: thickness, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  }).translate(0, 0, -thickness / 2)
}

// Height, half width, half depth and forward offset of each hammered band.
function shell(...bands: number[][]) {
  const vertices: number[] = []
  const indices: number[] = []
  const sides = 10
  bands.forEach(([y, width, depth, x = 0], i) => {
    for (let j = 0; j < sides; j++) {
      const a = Math.PI * 2 * j / sides
      vertices.push(x + width * Math.cos(a), y, depth * Math.sin(a))
      if (i === 0) continue
      const p = i * sides + j, q = i * sides + (j + 1) % sides
      indices.push(p - sides, p, q, q, q - sides, p - sides)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  const facets = g.toNonIndexed()
  facets.computeVertexNormals()
  return facets
}

export const patterns = {
  helm: shell([-.24,0,0],[-.20,.29,.23,-.03],[.09,.325,.307],[.24,.254,.27,-.03],[.33,.10,.14,-.06],[.354,0,0,-.05]),
  beak: cut([-.04,-.016,.30,-.018,.412,-.115,.235,-.229,.04,-.211,-.065,-.12], .49),
  brow: cut([-.13,.13,.195,.149,.372,.068,.01,.076,-.13,.001], .57),
  cuirass: shell([.03,0,0],[.115,.33,.25],[.35,.445,.33,.048],[.55,.46,.36,.037],[.716,.353,.29],[.81,.18,.22],[.83,0,0]),
  shoulder: shell([-.245,0,0],[-.20,.31,.29,-.04],[-.08,.34,.33,-.04],[.112,.296,.28],[.205,.19,.20],[.24,0,0]),
  cuff: shell([-.34,0,0],[-.27,.103,.122],[-.066,.159,.165],[0,.13,.143],[.02,0,0]),
  boot: cut([-.11,-.55,-.108,-.402,.037,-.379,.141,-.44,.31,-.481,.349,-.548], .26),
  cape: cut([.104,.09,-.197,.056,-.378,-.091,-.601,-.72,-.791,-1.04,-.512,-.99,-.456,-1.16,-.221,-1.08,-.166,-1.23,.06,-1.14,.158,-.365], .16),
  fin: cut([.038,-.289,.174,-.256,.322,-.094,.314,.14,.132,.318,.04,.27], .064),
  pavise: cut([-.376,.382,.376,.382,.373,-.48,.244,-.666,0,-.82,-.287,-.67,-.376,-.465], .12),
  veil: cut([.19,.14,-.014,.298,-.23,.224,-.316,.019,-.524,-.747,-.37,-.68,-.464,-1.013,-.11,-.832], .26),
  stole: cut([-.385,.089,-.05,.186,.308,.131,.441,-.076,.243,-.209,-.211,-.136,-.475,-.247], .25),
  robe: shell([-.51,0,0],[-.49,.54,.33,-.07],[-.25,.448,.307,-.021],[.24,.32,.24],[.48,.33,.264],[.51,0,0]),
}
export const sharedPatterns = new Set<T.BufferGeometry>(Object.values(patterns))
