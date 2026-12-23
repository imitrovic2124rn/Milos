import { gateLock } from './hardware'
import { edging } from './architecture'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { brazier, limestone, order, tracery, vessels, voussoir } from './carving'
import { bell, gate, stones } from './level'
import { emphasize } from './emphasis'
import { towerArt } from './towerArt'
import type { TowerStage } from './towerState'

const box = new T.BoxGeometry(1, 1, 1)
const cone = new T.CylinderGeometry(.43, 1, 1, 12)
const ring = new T.TorusGeometry(1, .16, 5, 10)
const gem = new T.OctahedronGeometry(1)
const stone = [0x3c3731, 0x4e4639, 0x655947, 0x474337, 0x60574a, 0x322e2a].map(color => new T.MeshLambertMaterial({ color, map: limestone }))
const vaultStone = [0x63513d, 0x695840, 0x715f49, 0x655944, 0x705e48, 0x574934].map(color =>
  new T.MeshLambertMaterial({ color, emissive: 0x936a49, emissiveIntensity: .22 }))
const distant = [0x28373d, 0x37444b, 0x424e54].map(color => new T.MeshLambertMaterial({ color, emissive: 0x7596b4, emissiveIntensity: 0 }))
const wetEdge = new T.MeshLambertMaterial({ color: 0x746d5b })
const wornHandle = new T.MeshLambertMaterial({ color: 0xab8256 })
const iron = new T.MeshLambertMaterial({ color: 0x715244 })
const oldIron = new T.MeshLambertMaterial({ color: 0x413731 })
const amber = new T.MeshBasicMaterial({ color: 0xffb263 })
const teal = new T.MeshBasicMaterial({ color: 0xb7a684 })
const cloth = new T.MeshLambertMaterial({ color: 0x623f39 })
const root = new T.MeshLambertMaterial({ color: 0x455443 })
const water = new T.MeshLambertMaterial({ color: 0x29434b, transparent: true, opacity: .72 })

export function fortress(scene: T.Scene | T.Group) {
  let seed = 473
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const batches = new Map<T.Group, Map<T.Material, T.BufferGeometry[]>>()
  const world = new T.Group()
  const skyline = new T.Group()
  skyline.position.z=-2
  scene.add(world, skyline)
  function group(x: number, y: number, z: number, parent = world) {
    const result = new T.Group()
    result.position.set(x, y, z)
    parent.add(result)
    return result
  }
  function piece(parent: T.Group, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    geometry: T.BufferGeometry = box, rz = 0, ry = 0) {
    const matrix = new T.Matrix4().compose(new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz)), new T.Vector3(w, h, d))
    if (!batches.has(parent)) batches.set(parent, new Map())
    const materials = batches.get(parent)!
    if (!materials.has(material)) materials.set(material, [])
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    materials.get(material)!.push(copy.applyMatrix4(matrix))
  }
  function arch(parent: T.Group, x: number, y: number, z: number, r: number, rise: number,
    height: number, thickness: number, depth: number, mats = stone) {
    for (const sign of [-1, 1]) {
      const side = x + sign * (r + thickness * .5)
      piece(parent, mats[0], side, y - height / 2, z, thickness, height, depth)
      piece(parent, mats[1], side, y - height + .35, z, thickness * 1.61, .7, depth * 1.24)
      piece(parent, mats[2], side, y, z, thickness * 1.42, .39, depth * 1.22)
      for (let j = 1; j < height; j++) piece(parent, mats[j % mats.length], side, y - j, z + depth * .49, thickness * .93, .94, .1)
    }
    const place = piece.bind(null, parent)
    order(place, mats, x, y, z + depth * .5 + .16, r, rise, height, thickness)
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (i + .025) / 13
      const b = Math.PI * (i + .975) / 13
      const profile = new T.Shape()
      profile.moveTo(Math.cos(a) * r, Math.sin(a) * rise)
      profile.lineTo(Math.cos(b) * r, Math.sin(b) * rise)
      profile.lineTo(Math.cos(b) * (r + thickness), Math.sin(b) * (rise + thickness))
      profile.lineTo(Math.cos(a) * (r + thickness), Math.sin(a) * (rise + thickness))
      profile.closePath()
      const geometry = voussoir(profile, depth, (Math.floor(x) + i) % 9 === 0)
      piece(parent, mats[i % mats.length], x, y, z - depth / 2, 1, 1, 1, geometry)
      geometry.dispose()
    }
  }

  const place = piece.bind(null, world)
  vessels(place, iron, 7.63, 0)
  for (const [x,y] of [[38,2.8],[79,-9.58],[98,-9.58],[139,2.87]]) tracery(place, stone, x, y, -7.23, 0)
  for (const s of stones) {
    piece(world, stone[5], s.x + s.w / 2, s.y + s.h / 2, -.4, s.w, s.h, 4.12)
    const rows = Math.ceil(s.h / .7)
    for (let row = 0; row < rows; row++) {
      const h = s.h / rows
      for (let off = 0; off < s.w - .065;) {
        const w = Math.min(s.w - off, off === 0 && row % 2 ? .84 : 1.12 + random() * 1.19)
        piece(world, stone[Math.floor(random() * stone.length)], s.x + off + w / 2, s.y + h * (row + .5), 1.68,
          w - .043, h - .055, .1 + random() * .21)
        off += w
      }
    }
    if (s.traversal === 'kick') {
      for (let y = s.y + .35; y < s.y + s.h - .15; y += .66)
        piece(world, wornHandle, s.x + .06, y, 1.78, .16, .28, .14, box, -.38)
    }
    if (s.traversal === 'vault' || s.traversal === 'slide') {
      piece(world, wornHandle, s.x + s.w / 2, s.y + (s.traversal === 'vault' ? s.h - .11 : .05), 1.79, s.w * .88, .085, .10)
    }
    if (s.traversal === 'slide') piece(world, stone[1], s.x + s.w / 2, s.y + .31, -3.45, s.w + .34, .58, 3.1)
    if (s.kind === 'wall') continue
    edging(world,s.x,s.y+s.h,2.36,s.w,!!s.oneWay)
    for (let off = 0; off < s.w - .045;) {
      const w = Math.min(s.w - off, 1.3 + random() * 1.1)
      piece(world, stone[2], s.x + off + w / 2, s.y + s.h - .1, 0, w - .037, .2, 4.65 - random() * .35)
      if (!s.oneWay && (off < .04 || s.w - off - w < .05 || Math.floor(off * 2) % 3 === 0))
        piece(world, wetEdge, s.x + off + w / 2, s.y + s.h - .027, 2.14, w * .88, .055, .11)
      off += w
    }
    if (s.oneWay) {
      for (let x = s.x + .2; x < s.x + s.w - .1; x += .38)
        piece(world, iron, x, s.y + .2, 2.18, .13, .13, .19, box, -.4)
    }
  }

  for (const [x, w, h, z] of [[-9, 7, 10, -29], [3, 6, 8, -22], [12, 3.5, 12, -20], [24, 10, 8, -32],
    [31, 4, 11, -25], [39, 8, 14, -18], [48, 6, 17, -15], [63, 11, 18, -20], [76, 10, 14, -25],
    [92, 11, 14, -23], [112, 14, 17, -24], [133, 12, 14, -28], [152, 11, 19, -26]]) {
    piece(skyline, distant[0], x, h / 2 - 8, z, w, h + 3, 3)
    piece(skyline, distant[1], x, h - 6.45, z, w + .72, .45, 3.5)
    for (let offset = -w / 2 + .46; offset < w / 2; offset += 1.5)
      piece(skyline, distant[1], x + offset, h - 5.98, z, .66, .88, 3.3)
    for (let i = -1; i <= 1; i++)
      piece(skyline, stone[5], x + i * w * .25, h - 8.3, z + 1.52, .27, 1.71, .06)
  }
  // Buttress the bridge ends below the walk line, leaving the gap clear.
  for (const [x,y] of [[.37,0],[10.26,0],[14.6,-.4],[20,-.4],[24.18,.75],[32.3,0],[47.96,0]]) {
    piece(world, stone[5], x, y - 2.86, 2.15, 1.18, 5.29, .85)
    for (let i = 0; i < 6; i++) {
      piece(world, stone[i % 2 ? 0 : 1], x, y - .86 - i * .749, 2.55, 1.08, .71, .42)
    }
    piece(world, stone[2], x, y - .38, 2.38, 1.42, .242, 1.087)
    piece(world, iron, x, y - .93, 2.86, .278, .278, .138, box, .785)
  }
  const tower = group(16, -2, -15, skyline)
  piece(tower, distant[0], 0, -.6, 0, 7.5, 9.2, 4.3)
  piece(tower, distant[1], 0, 4.05, 0, 8.3, .6, 4.6)
  arch(tower, 0, 7.75, -.4, 2.9, 2.1, 3.7, .64, 1.7, distant)
  for (const side of [-1, 1]) {
    piece(tower, distant[2], side * 3.61, 5, -.3, .56, 9.91, 2)
    piece(tower, distant[1], side * 3.61, 10.12, -.3, 1.17, 1.25, 2)
  }
  piece(tower, iron, 0, 6.22, -.45, 1.55, 2.62, 1.43, cone)
  piece(tower, wornHandle, 0, 4.99, -.42, 1.69, .17, 1.53, new T.CylinderGeometry(1,1,1,12))
  piece(tower, iron, 0, 7.92, -.52, .22, 1.09, .24)
  piece(tower, iron, 0, 4.85, -.4, .28, .55, .28)
  piece(tower, distant[1], 0, 10.59, -.65, 4.68, 3.75, 2.8, cone)
  piece(tower, iron, 0, 13.1, -.65, .15, 1.7, .15)
  const towerSignals = towerArt(tower)

  for (const x of [6, 19, 28, 38, 50, 67, 139, 152]) {
    const y = x >= 67 && x < 100 ? -4.7 : 1.55
    arch(world, x, y, x < 60 ? -6.3 : -5.5, x < 30 ? 3.1 : 4.45, x < 30 ? 3.6 : 4.75, 9.1, .73, 1.09)
  }
  arch(world, 58.1, -3.32, -10.58, 5.2, 6.24, 9, .79, 1.57)
  for (const x of [79, 88.5, 98]) {
    arch(world, x, -6.4, -6.35, 3.5, 3.35, 8.1, .66, 1.25, vaultStone)
    arch(world, x + .9, -5.2, -12.6, 4.2, 4.8, 9.4, .85, 1.7)
    if(x!==88.5) for (const side of [-1, 1]) {
      const px = x + side * 3.75
      piece(world, stone[1], px, -8.75, -2.82, .88, 4.3, 1.08)
      piece(world, stone[2], px, -6.59, -2.69, 1.14, .24, 1.21)
      piece(world, iron, px + .93, -10.55, -1.37, .46, .79, .62, cone)
    }
    if (x !== 88.5) {
      piece(world, iron, x - 2.9, -10.13, -1.83, .63, 1.76, .55)
      brazier(place, wornHandle, x - 2.9, -8.5, -1.83)
      piece(world, amber, x - 2.9, -8.5, -1.79, .17, .27, .16)
      const fire = new T.PointLight(0xffc183, 11, 8, 1.62)
      fire.position.set(x - 2.9, -8.23, -1.05)
      world.add(fire)
    }
  }
  for (const x of [33, 49, 62, 103, 127, 153]) {
    const y = x > 54 && x < 110 ? -5 : 2
    piece(world, stone[5], x, y, -4.65, 1.2, 15, 1.45)
    piece(world, stone[1], x, y + 5.5, -4.55, 1.55, .44, 1.81)
    if (x > 58) piece(world, stone[0], x, y + 3, -8.6, 9, 12, 1.4)
  }
  for (const x of [69, 98, 154]) {
    const y = x > 53 && x < 105 ? -11 : 0
    piece(world, stone[5], x, y - 2.25, 3.55, 1.55, 4, 1.45)
    piece(world, stone[0], x, y - .23, 3.6, 1.8, .42, 1.65)
  }
  piece(world, water, 20, -6.25, -.65, 64, .085, 17)
  piece(world, water, 68, -12.7, -.65, 49, .085, 15)
  // Rubble collects at the broken ends, leaving long fighting lanes quiet.
  for(const [edge,y] of [[10,0],[15,-.4],[32.4,0],[51.8,0],[70,-11],[104.7,-11],[141,1.2]]){
    for(let i=0;i<6;i++){
      const h=.09+random()*.18
      piece(world,stone[i%stone.length],edge+(random()-.5)*1.72,y+h*.45,-1.64-random()*.84,
        .15+random()*.42,h,.21+random()*.31,box,random()*.44)
    }
  }
  const chains = [[52.35, 7, -4, 14], [74, 5, -6, 6], [145, 14, -3.3, 22]]
    .map(([x, y, z, count]) => {
      const chain = group(x, y, z-1.6)
      for (let i = 0; i < count; i++) piece(chain, oldIron, 0, -i * .52, 0, .133, .267, .118, ring, 0, i % 2 ? 1.23 : .08)
      return chain
    })
  for (const x of [38.4, 41.15]) {
    piece(world, iron, x, 1.03, -1.47, .22, 2.05, .31)
    piece(world, iron, x + .29, 1.43, -1.47, .17, 1.48, .25, box, -.48)
  }
  const banners = [[38, 6], [51, 6.8], [84, -2.7], [102, -2.8], [139, 8.1]].map(([x, y]) => {
    const banner = group(x, y, -3.2)
    for (let i = 0; i < 5; i++) piece(banner, cloth, (i - 2) * .16, -1 + (i % 2) * .14, 0, .18, 2 - (i % 2) * .28, .05)
    piece(world, iron, x, y, -3.2, 1.34, .09, .12)
    return banner
  })
  for (const [x, y] of [[48, 5.5], [55, -1], [69, -2.3], [99, -1.4], [132, 8.4]]) {
    for (let j = 0; j < 4; j++) {
      const path = new T.CatmullRomCurve3([new T.Vector3(x + j * .3, y + 2, -3.7),
        new T.Vector3(x - .35 + j * .31, y + .5, -2.9), new T.Vector3(x + .4 + j * .45, y - 1.3, -2.85),
        new T.Vector3(x - .5 + j * .61, y - 2.7 - j * .51, -3)])
      const geometry = new T.TubeGeometry(path, 9, .12 - j * .02, 5, false)
      piece(world, root, 0, 0, 0, 1, 1, 1, geometry)
      geometry.dispose()
    }
  }
  for (const [x, y] of [[46, -6.9], [56, -4.25], [64, -6.75], [86, -11], [106, -11], [122, 0], [138, 1.2], [149, 1.2], [35, 0], [7, 0]]) {
    const green = x === 46
    if (green) {
      piece(world, iron, x, y + 1.25, -1.65, .23, .53, .28)
      piece(world, teal, x, y + 1.57, -1.7, .23, .33, .2, gem)
    } else brazier(place, wornHandle, x, y + 1.54, -1.69)
    const light = new T.PointLight(green ? 0x84bcab : 0xffaa66, 7, 5.5, 1.5)
    light.position.set(x, y + 1.55, -.45)
    world.add(light)
  }
  const portcullis = group(gate.x + gate.w / 2, 0, 0)
  for (let z = -1.52; z < 1.7; z += .43) {
    piece(portcullis, iron, (z % .2) * .9, 2.77, z, .4, 5.38, .14)
    piece(portcullis, iron, 0, .16, z, .21, .29, .14, cone, Math.PI)
  }
  for (let y = .9; y < 5.4; y += 1.1) piece(portcullis, iron, .11, y, 0, .47, .17, 3.58)
  piece(portcullis, iron, .34, 2.63, 1.7, .2, 5.25, .25)
  const lock=gateLock(portcullis,1.89)
  const finalBell = group(bell.x, bell.y + 4.9, -1.35)
  piece(finalBell, iron, 0, 0, 0, 1.44, 2.15, 1.27, cone)
  piece(finalBell, iron, 0, -1.055, 0, 1.47, .18, 1.31, new T.CylinderGeometry(1, 1, 1, 12))
  piece(finalBell, amber, 0, -1.22, .26, .14, .33, .14)
  piece(world, stone[2], bell.x, bell.y + .34, -.64, 1.09, .65, .72)
  piece(world, iron, bell.x, bell.y + 1.09, -.65, .72, .72, .2, ring, 0, .22)
  for (const [parent, materials] of batches) {
    for (const [material, geometries] of materials) {
      const merged = mergeGeometries(geometries)
      if (merged) {
        const mesh = new T.Mesh(merged, material)
        parent.add(mesh)
        if (material === water) emphasize(mesh, 'water', 0)
        else if (material === iron || material === oldIron) emphasize(mesh, 'metal', 0)
        else if (material === root) emphasize(mesh, 'growth', 0)
        else if (material === cloth) emphasize(mesh, 'fabric', 0)
      }
      geometries.forEach(g => g.dispose())
    }
  }
  return {
    animate(time: number, cameraX: number, open: boolean, flash: number, dt: number,
      stage: TowerStage, warning: number, reduced: boolean, nearGate=false) {
      skyline.position.x = (cameraX - 9) * .11
      distant.forEach(material => { material.emissiveIntensity = flash * .53 })
      chains.forEach((chain, i) => { chain.rotation.z = Math.sin(time * .53 + i) * .007 })
      banners.forEach((banner, i) => { banner.rotation.y = Math.sin(time * 1.6 + i) * .43 })
      portcullis.position.y += ((open ? 5.47 : 0) - portcullis.position.y) * (1 - Math.exp(-7 * dt))
      lock(open,nearGate)
      finalBell.rotation.z = Math.sin(time * .8) * .015
      towerSignals(stage, time, warning, reduced)
    },
    reset(open: boolean) { portcullis.position.y = open ? 5.47 : 0; lock(open) },
  }
}
