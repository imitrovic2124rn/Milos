import { climbingChain, controlModel, fittingLight, gateLock, isHardwareMetal } from './hardware'
import { dressDistrict } from './districtBays'
import { relief, edging } from './architecture'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {roomAt,type Area,type Fixture} from './campaign'
import { brazier, limestone, oak, order, sconce, tracery, vessels, voussoir } from './carving'
import { fortress } from './fortress'
import { emphasize, type Emphasis, type EmphasisKind } from './emphasis'
import { PersonRig } from './personRig'
import { towerArt } from './towerArt'
import type { TraversalChain } from './level'
import type { TowerStage } from './towerState'
import type { SpeakingPose } from './dialogue'

const cube = new T.BoxGeometry(1, 1, 1)
const round = new T.CylinderGeometry(1, 1, 1, 12)
const bellShape = new T.CylinderGeometry(.39, 1, 1, 14)
const wheel = new T.TorusGeometry(1, .093, 5, 22)
const masonry = [
  [0x39332c, 0x4b4337, 0x665d4c, 0x464237, 0x302c27, 0x585145],
  [0x39312b, 0x4e4436, 0x675746, 0x473c32, 0x302a25, 0x5a4d41],
  [0x494640, 0x696257, 0x908770, 0x4d493c, 0x352f28, 0x5c5546],
  [0x343930, 0x474c3b, 0x626450, 0x414639, 0x2a2f28, 0x555c49],
  [0x403430, 0x54453e, 0x69584b, 0x4e4138, 0x322b27, 0x5e5048],
].map(row => row.map(color => new T.MeshLambertMaterial({ color, map: limestone })))
const brass = new T.MeshLambertMaterial({ color: 0x8b7354 })
const wood = new T.MeshLambertMaterial({ color: 0x82654b, map: oak })
const timber = new T.MeshLambertMaterial({color:0x503829,map:oak})
const oxidized = new T.MeshLambertMaterial({color:0x45372e})
const patina = new T.MeshLambertMaterial({color:0x65533a})
const mineral = new T.MeshLambertMaterial({color:0x837e62})
const soot = new T.MeshLambertMaterial({color:0x211f1b})
const daylit = new T.MeshBasicMaterial({color:0xb6a78a})
const rust = new T.MeshLambertMaterial({ color: 0x795744 })
const bright = new T.MeshBasicMaterial({ color: 0xf5b274 })
const chalk = new T.MeshBasicMaterial({ color: 0xb5c7bb })
const paper = new T.MeshLambertMaterial({ color: 0xc1ad7d })
const clan = [0x763f39, 0x3d626f, 0xa0987c, 0x753e39].map(color => new T.MeshLambertMaterial({ color }))
const waterMaterial = new T.MeshLambertMaterial({ color: 0x3f6467, opacity: .69, transparent: true })
const vines = new T.MeshLambertMaterial({ color: 0x465443 })
const shelterStone = new T.MeshLambertMaterial({ color: 0x1b282b })
const wetEdge = new T.MeshLambertMaterial({ color: 0x647378 })
const farStone = [0x302c27, 0x423d34].map(color => new T.MeshLambertMaterial({
  color, emissive: 0x839cb4, emissiveIntensity: 0,
}))
const warmMetal = new T.MeshLambertMaterial({ color: 0xb19368 })
const sealPaper = new T.MeshLambertMaterial({ color: 0xe0c897, emissive: 0x705a37, emissiveIntensity: .27 })
const dustGold = new T.MeshBasicMaterial({ color: 0xb9a17b })
const shaftLight = new T.MeshBasicMaterial({
  vertexColors:true, transparent:true, blending:T.AdditiveBlending, depthWrite:false, side:T.DoubleSide,
})
const lampCore = new T.MeshBasicMaterial({ color: 0xe4ae76 })
const lampEmber = new T.MeshBasicMaterial({ color: 0x87603d })
const quayStone = new T.MeshLambertMaterial({ color: 0x435057 })
const quayCut = new T.MeshLambertMaterial({ color: 0x56686b })
const quayBank = new T.MeshLambertMaterial({ color: 0x365045 })
const quayReeds = new T.MeshLambertMaterial({ color: 0x658674 })
const quayWater = new T.MeshLambertMaterial({ color: 0x2c4f51, emissive: 0x244847, emissiveIntensity: .35 })
const deepWater = new T.MeshBasicMaterial({ color: 0x192f2b })
const quayChannel = new T.MeshLambertMaterial({ color: 0x1a292c })
const quayGlint = new T.MeshBasicMaterial({ color: 0x527c76 })

type Batch = Map<T.Material, T.BufferGeometry[]>
const temp = new T.Object3D()

export function districtArt(index: number, area: Area, scene: T.Scene, state: (flag: string) => boolean, chains: readonly TraversalChain[]) {
  const stone = masonry[index < 5 ? index : 0]
  const root = new T.Group()
  const moving = new T.Group()
  const distant = new T.Group()
  const staticMesh = new T.Group()
  distant.position.z=-2
  root.add(distant, staticMesh, moving)
  scene.add(root)
  const batches = new Map<T.Group, Batch>()
  let seed = 421 + index * 193
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const make = (parent: T.Group, mat: T.Material, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, geometry: T.BufferGeometry = cube, rotation = 0) => {
    temp.position.set(x, y, z)
    temp.scale.set(sx, sy, sz)
    temp.rotation.set(0, 0, rotation)
    temp.updateMatrix()
    if (!batches.has(parent)) batches.set(parent, new Map())
    const batch = batches.get(parent)!
    if (!batch.has(mat)) batch.set(mat, [])
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    batch.get(mat)!.push(copy.applyMatrix4(temp.matrix))
  }
  const shape = (mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
    geometry = cube as T.BufferGeometry, rotation = 0) => make(staticMesh, mat, x, y, z, w, h, d, geometry, rotation)

  function span(x: number, y: number, z: number, r: number, rise: number, leg: number, thickness: number, pointed = false) {
    if(z<=-4.5)z-=.56
    for (const sign of [-1, 1]) {
      const side = x + sign * (r + thickness * .5)
      shape(stone[0], side, y - leg * .5, z, thickness, leg, 1.15)
      shape(stone[2], side, y, z + .12, thickness * 1.5, .35, 1.45)
      for (let j = .6; j < leg - .3; j += .88)
        shape(stone[Math.floor(random() * 5)], side, y - j, z + .62, thickness * .99, .81, .19)
    }
    order(shape, stone, x, y, z + .76, r, rise, leg, thickness, pointed)
    const count = 15
    for (let i = 0; i < count; i++) {
      const profile = new T.Shape()
      const start = Math.PI * (i + .026) / count
      const end = Math.PI * (i + .974) / count
      const dy = (a: number) => Math.sin(a) * (pointed ? .8 + Math.sin(a) * .2 : 1)
      profile.moveTo(Math.cos(start) * r, dy(start) * rise)
      profile.lineTo(Math.cos(end) * r, dy(end) * rise)
      profile.lineTo(Math.cos(end) * (r + thickness), dy(end) * (rise + thickness))
      profile.lineTo(Math.cos(start) * (r + thickness), dy(start) * (rise + thickness))
      profile.closePath()
      const block = voussoir(profile, .9, (Math.floor(x) + i) % 11 === 0)
      shape(stone[(i + 1) % 6], x, y, z - .4, 1, 1, 1, block)
      block.dispose()
    }
  }
  // A tie and two knee braces. These stay well behind the deck plane.
  function truss(x:number,y:number,z:number,w:number,h:number) {
    shape(timber,x,y,z,w+.8,.64,1.08)
    for(const side of [-1,1]){
      const post=x+side*(w*.5-.38)
      shape(timber,post,y-h*.5,z,.64,h,1.02)
      shape(stone[0],post,y-h+.63,z,1.13,1.26,1.44)
      shape(stone[1],post,y-h+1.28,z,1.3,.22,1.62)
      shape(timber,post-side*1.19,y-1.19,z,.35,3.44,.71,cube,side*.785)
      relief(staticMesh,'grain',post-side*1.19,y-1.19,z+.39,3.26,.31,.43,-side*.785)
      relief(staticMesh,'iron',post,y-.31,z+.59,.9,.36,.62)
      relief(staticMesh,'hub',post,y-.28,z+.67,.28,.28,.57)
      for(let i=1;i<h-2;i+=3.1)
        relief(staticMesh,'grain',post,y-i-1.15,z+.53,3,.52,.33,Math.PI/2)
    }
  }

  function ruin(x:number,y:number,z:number) {
    for(let i=0;i<4;i++){
      const h=2.15-i*.5
      shape(stone[i],x+i*.6,y+h*.5,z,.57,h,1.2)
      shape(stone[4],x+i*.6,y+h,z,.67,.27,1.23,cube,-.25)
    }
    for(let i=0;i<5;i++){
      const w=.4+.22*Math.cos(i*2)
      shape(stone[i],x+2.27+i*.53,y+w*.25,z+.35,w,w*.5,.7,cube,i%2?.22:-.26)
    }
    relief(staticMesh,'ashlar',x+.27,y+.67,z+.64,1.05,1.23,.38)
  }

  // Batched, depth-tested light in the window reveals. Falloff is baked
  // into the vertices and has no dependency on bloom or additional lights.
  function windowLight(x:number,y:number,z:number,h:number) {
    const spread = new T.PlaneGeometry(1,1,6,4)
    const points=spread.getAttribute('position')
    const colors=[]
    for(let i=0;i<points.count;i++){
      const u=points.getX(i), v=points.getY(i)+.5
      const f=.094*Math.pow(1-2*Math.abs(u),2)*Math.pow(v,1.5)
      colors.push(f,f*.79,f*.49)
      points.setX(i,u*(1.75-v*.75)-(1-v)*.22)
    }
    spread.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    shape(shaftLight,x,y-h*.3,z,2.45,h*1.47,1,spread)
    spread.dispose()
  }

  function lancet(x:number,y:number,z:number,h:number) {
    shape(stone[0],x,y-2.3,z-.89,3.65,h+8.3,.97)
    shape(stone[4],x,y,z-.43,2.21,h+1.28,.54)
    windowLight(x,y,z+.82,h)
    shape(soot,x,y,z,1.7,h+.82,.65)
    for(const side of [-1,1]){
      shape(stone[1],x+side*.76,y,z+.24,.24,h+.54,.61)
      shape(stone[2],x+side*.37,y+h*.5+.25,z+.24,.23,1.16,.61,cube,side*.77)
      shape(daylit,x+side*.21,y,z+.35,.32,h,.05)
    }
    for(const v of [-.29,.17,.39])shape(soot,x,y+h*v,z+.45,1,.095,.14)
    shape(stone[2],x,y-h*.5,z+.36,1.9,.26,.82)
  }

  function spillway(x:number,y:number,r:number) {
    const spring=y+3.6, rise=r*.66
    shape(soot,x,y+1,-13,r*2+2,19,1)
    span(x,spring,-7.7,r,rise,9,.74)
    span(x,spring-.4,-10.7,r*.79,rise*.76,9,.48)
    for(const offset of [-1,0,1])lancet(x+offset*1.84,spring-.05,-12,offset?2.8:4.2)
    for(const side of [-1,1]){
      const jamb=x+side*(r+.36)
      shape(stone[0],jamb,y+.43,-7,1.23,1.66,1.58)
      shape(stone[2],jamb,y+1.25,-7,1.43,.22,1.71)
      relief(staticMesh,'scale',jamb,y+2.33,-6.1,.66,1.86,.39)
      // Interrupted lines of chalk left by the high water.
      for(let i=0;i<3;i++)shape(mineral,jamb,y+1.45+i*.145,-6.08,.86-i*.14,.053,.09)
    }
    const drain=x-r*.55, lip=spring-.54
    shape(stone[0],drain,y+1.34,-7.11,1.71,3.35,1.2)
    shape(stone[1],drain,lip+.47,-6.68,2.04,.22,1.52)
    shape(soot,drain,lip,-6.5,1.82,.85,1.12)
    relief(staticMesh,'flue',drain,lip,-5.87,1.6,.67,.52)
    const group=new T.Group()
    moving.add(group)
    make(group,quayGlint,0,0,0,.055,.19,.06)
    runoff.push({group,x:drain,y:lip-.4})
  }

  function lantern(x: number, y: number, z: number, power = 5) {
    if (z < -2) {
      const length = index === 1 && x<30 ? .31 : 9.7
      shape(rust, x, y + .33 + length / 2, z, .066, length, .084)
      shape(brass, x, y + .45, z, .135, .135, .107, wheel)
    }
    sconce(shape, brass, x, y, z)
    shape(rust, x, y - .27, z - .13, .23, .65, .19)
    shape(brass, x, y + .19, z, .33, .08, .31)
    shape(bright, x, y, z, .19, .29, .2)
    const light = new T.PointLight(0xf6ae72, power, 6, 1.65)
    light.position.set(x, y, z + .7)
    staticMesh.add(light)
  }
  function cloth(x: number, y: number, z: number, w: number, h: number) {
    for (let i = 0; i < 7; i++) {
      const length = h - (i % 3) * .21
      shape(clan[Math.min(3, index === 0 ? 0 : index - 1)], x + (i / 7 - .5) * w, y - length / 2, z, w / 7 + .018, length, .11, cube, .055)
    }
    shape(rust, x - w * .075, y, z, w * 1.3, .08, .14)
    const axis = x - w * .075
    shape(paper, axis, y - h * .31, z + .084, .17 * w, .19 * h, .043)
    for (const sign of [-1,1]) {
      shape(brass, axis + sign * w * .397, y - h * .432, z + .093, .047, .857 * h, .049, cube, .055)
      shape(paper, axis + sign * w * .14, y - h * .297, z + .096, .079, .42 * w, .046, cube, sign * -.648)
    }
  }
  function pipe(points: number[][], radius: number, mat = rust) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const tube = new T.TubeGeometry(path, points.length * 5, radius, 6, false)
    shape(mat, 0, 0, 0, 1, 1, 1, tube)
    tube.dispose()
  }

  const original = index === 0 ? fortress(root) : undefined
  const towerView = index === 1 ? [24, -1.6, -12] : index === 4 ? [15.7, .18, -16] : index === 5 ? [5.8, -1.3, -13] : undefined
  const towerSignals = towerView && (() => {
    const landmark = new T.Group()
    landmark.position.set(towerView[0], towerView[1], towerView[2])
    landmark.scale.setScalar(index === 5 ? .85 : .77)
    distant.add(landmark)
    return towerArt(landmark, true)
  })()
  const weightChain=new T.Group(), families=new T.Group(), barred=new T.Group()
  let slipped=state('drum-start')?1:0
  let chamberBell: T.Group | undefined
  const props: { group: T.Group; spin: number; flag?: string }[] = []
  const plants: { group: T.Group; x: number; y: number }[] = []
  const quayRipples = index === 1 ? new T.Group() : undefined
  if (quayRipples) moving.add(quayRipples)
  const loads = (area.loads ?? []).map(load => {
    const group = new T.Group()
    group.position.set(load.x, load.start, -.36)
    moving.add(group)
    if(load.flag==='ram-fallen') {
      make(group,wood,0,.45,0,.394,load.width,.96,round,Math.PI/2)
      make(group,rust,2.1,.47,0,.8,.98,2.25)
      make(group,brass,2.5,.47,0,.77,.61,1.67,bellShape,-Math.PI/2)
      for(const x of [-1.85,-1.6,.9,1.65]) make(group,brass,x,.45,0,.12,.93,2.15)
    } else make(group, stone[1], 0, .37, 0, load.width, .74, 2.4)
    for (let i = -2; i <= 2; i++) {
      make(group, rust, i * load.width / 5, .43, 1.22, .105, .87, .13)
      shape(clan[0], load.x + i * load.width / 5, load.y + .085, -1.37, .58, .093, .32)
    }
    const cables = [-1, 1].map(sign => {
      const rope = new T.Mesh(cube, rust)
      rope.position.x = load.x + sign * load.width * .36
      rope.position.z = -.5
      moving.add(rope)
      return rope
    })
    return { group, load, cables }
  })
  const pendulums=chains.map(c=>{
    if(index===0)shape(oxidized,c.x,c.top+4.27,-1.65,.34,6.5,.62)
    return climbingChain(moving,c,make)
  })
  const bells = area.fixtures.filter(f => f.soundAt).map(f => {
    const at = f.soundAt!
    const group = new T.Group()
    group.position.set(at.x, at.y + 2.2, -1.40)
    moving.add(group)
    make(group, rust, 0, -.24, 0, .49, .67, .32, bellShape)
    make(group, brass, 0, -.59, 0, .51, .12, .32, round)
    make(group, warmMetal, 0, -.67, .04, .093, .23, .093)
    shape(stone[1], at.x, at.y + 2.42, -1.65, 1.22, .18, .51)
    shape(wood, (f.x + at.x) / 2, at.y + 2.24, -1.52, Math.abs(at.x - f.x), .058, .075)
    const length=at.y+2.24-(f.y+1.08)
    shape(brass,f.x,f.y+1.08+length/2,-1.52,.052,Math.abs(length),.06)
    shape(warmMetal,f.x,at.y+2.24,-1.49,.31,.31,.17,wheel)
    return { group, id: f.id }
  })
  const clusters = [
    [[7, 0], [20, -.4], [44, 0], [51, 0]], [[10, 0], [26, 0], [81, -5.5], [89, -5.5]],
    [[28, -2], [32, -2], [46, -2], [65, -2]], [[21, .9], [43, -10], [49, -10]],
    [[8, 0], [19, 2.2], [56, -.2], [75, -3.2]], [[8, 0], [29, 0], [53, -3]],
  ]
  for (const [x, y] of clusters[index] ?? [[23, 0], [49, 0], [88, 0]]) {
    const group = new T.Group()
    group.position.set(x, y, -.94)
    moving.add(group)
    plants.push({ group, x, y })
    for (let stem = 0; stem < 8; stem++) {
      const offset = (stem - 3.5) * .17
      const h = .19 + .62 * random()
      make(group, vines, offset, h * .43, -.06 - random() * .38, .042 + random() * .025, h, .07, cube, -.26 * offset)
      if (stem % 3 === 0) make(group, vines, offset + .075, h * .7, -.08, .06, .22, .08, cube, -.51)
    }
  }
  const poweredMarks: { part: Emphasis; flag: string }[] = []
  function focusPart(parent: T.Group, mat: T.Material, kind: EmphasisKind,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(cube, mat)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return { mesh, mark: emphasize(mesh, kind, 0) }
  }
  function rotor(x: number, y: number, r: number, flag: string, blades = 8, z = -3.3) {
    const group = new T.Group()
    group.position.set(x, y, z)
    moving.add(group)
    make(group, wood, 0, 0, 0, r, r, 2.3, wheel)
    if (r > 1) {
      make(group, rust, 0, 0, .19, r * .728, r * .728, 1.16, wheel)
      for (let i = 0; i < blades * 3; i++) {
        const a = Math.PI * 2 * i / (blades * 3)
        const sin = Math.sin(a), cos = Math.cos(a)
        make(group, i % 3 ? rust : brass, sin * r, cos * r, .204, .33, r * .275, .42, cube, -a)
        make(group, warmMetal, sin * r * .916, cos * r * .916, .474, .143, .143, .086, cube, -a)
      }
    }
    relief(group,'hub',0,0,.4,.65,.65,.62)
    make(group, brass, 0, 0, .13, .42, .42, .24, wheel)
    poweredMarks.push({ part: focusPart(group, warmMetal, 'interactable', .22, .12, .35, .18, .27, .12).mark, flag })
    for (let i = 0; i < blades; i++) {
      const a = i * Math.PI * 2 / blades
      make(group, wood, Math.sin(a) * r * .51, Math.cos(a) * r * .51, 0, .27, r * .98, .44, cube, -a)
      make(group, rust, Math.sin(a) * r, Math.cos(a) * r, 0, .54, .25, .79, cube, -a)
    }
    props.push({ group, spin: .62, flag })
    return group
  }

  // Thick carcass behind a single dark relief per run of bindings.
  // Uprights interrupt every shelf edge. No light coping on the back wall.
  function bookcase(x:number, base:number, bays:number, rows:number, catalogue=false) {
    const w=bays*2.33, h=rows*1.08, z=-4.9
    shape(shelterStone,x,base+h/2,z-.61,w+.36,h+.4,.58)
    for(let i=0;i<=bays;i++){
      const left=x-w/2+i*2.33
      shape(wood,left,base+h/2,z,.19,h+.27,.85)
      for(const d of [.31,h-.26])shape(brass,left,base+d,z+.42,.23,.11,.17)
      if(i===bays)continue
      for(let j=0;j<rows;j++){
        const mid=left+1.165,y=base+j*1.08
        shape(wood,mid,y,z,2.18,.125,.68)
        // Closed lower cupboards leave a quiet field behind moving actors.
        if(!catalogue && j<2 && x<75){
          shape(timber,mid,y+.54,z+.18,2.04,.91,.25)
          if(j===1)relief(staticMesh,'iron',mid,y+.54,z+.34,.67,.17,.33)
          continue
        }
        if(catalogue && j<3){
          relief(staticMesh,'index',mid,y+.53,z+.36,2.11,.88,.45)
          continue
        }
        const variation=(i*3+j*5+Math.round(x)+Math.floor(j/4))%7
        if(variation===4){
          // A censored shelf with its warrant nailed to the brace.
          shape(wood,mid,y+.53,z+.24,2.25,.21,.16,cube,.29)
          shape(clan[0],mid+.21,y+.47,z+.35,.32,.48,.06)
          shape(brass,mid+.21,y+.53,z+.4,.1,.1,.06)
        }else{
          const short=variation<3
          const height=.71+variation*.033
          relief(staticMesh,variation%2?'spines':'ledger',mid-(short?.43:0),y+.07+height*.5,z+.35,short?1.24:2.1,height,.24+.024*variation)
          if(short && variation!==2){
            relief(staticMesh,'roll',mid+.64,y+.29,z+.36,.76,.43,.54)
            if(!variation)relief(staticMesh,'roll',mid+.65,y+.67,z+.36,.63,.32,.43,-.035)
          }
        }
      }
    }
    shape(wood,x,base+h,z,w+.56,.32,1.04)
    for(const side of [-1,1])shape(wood,x+side*(w*.5-.38),base+h+.53,z,.17,1.43,.49,cube,side*.76)
  }
  const bookDrum=new T.Group(), shutters=new T.Group(), dust=new T.Group()
  const foldedBrace=new T.Group()
  const shafts=new T.Group(), foldedWalk=new T.Group()
  const catches:{id:string; plaque:ReturnType<typeof relief>; latch:ReturnType<typeof relief>}[]=[]
  function archive() {
    moving.add(bookDrum,shutters,dust,shafts,foldedWalk,foldedBrace)
    // Narrow bands of light behind the actors. One mesh for the three
    // lancets, with soft edges and a falloff towards the floor.
    const vertices:number[]=[],colours:number[]=[],faces:number[]=[]
    for(const offset of [-1,0,1]){
      const start=vertices.length/3
      for(let i=0;i<5;i++){
        const x=offset*.92+(i-2)*.19, weight=[0,.18,.21,.18,0][i]
        vertices.push(60+x,offset?4.9:5.85,-3.1, 58.7+x*1.43,-1.8,-3.1)
        colours.push(weight,weight*.72,weight*.39,0,0,0)
        const j=start+i*2
        if(i)faces.push(j-2,j-1,j,j,j-1,j+1)
      }
    }
    const rays=new T.BufferGeometry()
    rays.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    rays.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    rays.setIndex(faces)
    shafts.add(new T.Mesh(rays,shaftLight))
    // Stowed sections show the mechanism at the bindery end without
    // suggesting that the open drop already supports the player.
    for(const sign of [-1,1]){
      relief(foldedWalk,'grain',56.32+sign*.17,6.92,-1.64,2.35,.28,.51,Math.PI/2-sign*.1)
      relief(foldedWalk,'hub',56.32+sign*.27,5.97,-1.53,.32,.32,.62)
    }
    for(const x of [56.36,64.63])shape(brass,x,5.69,-1.76,.42,.39,1.24)
    for(const y of [-2,5.9]){
      relief(staticMesh,'iron',77.55,y+1.73,-1.93,1.21,.23,.84)
      for(const sign of [-1,1])shape(brass,77.55+sign*.26,y+2.05,-1.91,.064,.79,.16,cube,sign*.61)
    }
    // Fixed front framing above the highest occupied space.
    for(const x of [34,58,82,105]){
      shape(stone[0],x,16.8,3.4,1.5,4.9,1.38)
      for(const side of [-1,1])shape(wood,x+side*1.7,15.52,3.4,.4,4,1.04,cube,-side*.93)
    }
    // Sky court, catalogue, open nave and the recessed tribunal.
    for(const [x,y,r,h] of [[10,3,4,4],[28,2,5,6],[43,4,4.9,7],[60,6,7.6,6.4],[89,8,6,7],[101,8,5,5],[124,9,6,5]])
      span(x,y,-8.7,r,h,11,.87,true)
    for(const [x,y] of [[10,1],[28,0],[43,1.1],[60,2.6],[89,6.5],[101,6.2],[124,6.4]])
      tracery(shape,stone,x,y,-10.1,1)
    for(const x of [24,32,39,81,94,108,115,132]){
      const base=x>90?4.7:-2
      for(let i=0;i<4;i++){
        const y=base+i*3
        shape(stone[1],x,y+1.5,-5,1.19,3,1.3)
        relief(staticMesh,i%2?'brick':'ashlar',x,y+1.45,-4.29,1.13,2.84,.35)
        shape(stone[2],x,y,-4.87,1.48,.21,1.49)
      }
    }
    vessels(shape,rust,31.57,-2)
    ruin(23,-2,-2.95)
    for(const x of [25,38]){
      pipe([[x,11,-3.7],[x-1,6,-3.8],[x+.4,2,-3.6],[x-.8,-3,-3.7]],.2,vines)
      for(let i=0;i<3;i++){
        const y=i*(1.84+x*.016)+.65*Math.sin(x*2+i)
        const fork=x+.4-i*.33
        pipe([[fork,y,-3.7],[fork-1,y+1,-3.6],[fork-2,y+.89,-3.6]],.067,vines)
        relief(staticMesh,'reed',fork-1.4,y+.76,-3.39,.46+i*.086,1.07,.62,1.46+Math.cos(x+i)*.49)
      }
    }
    bookcase(36,.43,2,5,true)
    bookcase(47.9,-2,3,6,true)
    bookcase(55,-2,2,10)
    bookcase(65.4,-2,2,11)
    bookcase(71,-2,2,8)
    // Corbels beneath the stair bookcase and a recessed flight behind
    // the three stone landings. The shallow returns stay in shadow.
    for(let i=0;i<16;i++){
      const h=-2+(i+1)*.412
      shape(stone[0],81.9+i*.67,h-3.5,-6.1,.7,7,.84)
    }
    for(const x of [84.7,86.6,89.4,91.3]){
      shape(wood,x,.24,-4.93,.29,4.54,.46)
      shape(wood,x+.27,1.92,-4.92,.16,1.25,.43,cube,-.55)
    }
    bookcase(88,2.5,3,5)
    bookcase(105,4.7,2,6)
    lancet(112.2,8.18,-6.8,4.4)
    // Copyist's bench in the gap between the tall reading cases.
    for(const side of [-1,1])shape(timber,112.2+side*1.36,5.24,-3.5,.28,1.08,1)
    shape(timber,112.2,5.83,-3.5,3.39,.19,1.32)
    relief(staticMesh,'roll',111.43,6.11,-2.86,1.27,.39,.61)
    relief(staticMesh,'ledger',113,6.27,-2.86,1.18,.71,.48)
    relief(staticMesh,'grain',112.2,5.83,-2.81,3.31,.19,.45)
    bookcase(118.5,4.7,2,7)
    bookcase(129,4.7,2,5)
    for(const [x,y] of [[12,3.4],[27,.9],[37,3.5],[42,.76],[51,1.25],[55,8.5],[60,2.9],[70,1.8],[73,8.3],[77.5,2.8],[88,6.44],[94,8.3],[101,8.4],[112,8],[124,9],[132,8]])
      lantern(x,y,-2.56,8.4)
    for(const c of chains){
      shape(wood,c.x,c.top+1.16,-1,1.76,.23,2.07)
    }
    // Folding walk and book crane share the same trussed timber construction.
    for(const x of [53,67,74.4,80.66]){
      shape(wood,x,4.53,-3,.37,13.3,.57)
      for(const y of [-.7,3.6,8.1]){
        relief(staticMesh,'grain',x,y,-2.68,3.83,.36,.53,Math.PI/2)
        relief(staticMesh,'iron',x,y+1.99,-2.66,.49,.22,.76)
      }
      for(const side of [-1,1])shape(wood,x+side*.87,4.44,-2.85,.21,2.92,.33,cube,-side*.68)
    }
    for(let i=0;i<6;i++)relief(staticMesh,'splinter',63.53+i,-2.22,2.345,.91,.24,.84)
    for(const side of [-1,1])relief(foldedBrace,'splinter',66.2+side*1.13,-.85,-1.32,3.43,.34,.85,side*.79)
    relief(foldedBrace,'bolt',66.2,.25,-1.26,.42,.6,.76)
    // The upper stack has a deep gable, a clerestory and a crane beam.
    span(77.55,9.13,-8.5,4.64,4.8,11.6,.86,true)
    for(const x of [55,65.4,77.55,88,105,118.5]){
      const y=x===77.55?11.17:x===88?8.05:x===118.5?12.65:x===65.4?10.38:x===105?11.31:9.32
      span(x,y,-6.55,2.28,1.94,5.7,.4,true)
      relief(staticMesh,'wedge',x,y+2.04,-5.86,.57,.76,.43)
    }
    for(const x of [53,67,74.4,80.66])shape(wood,x,12.19,-3.41,.53,4,.59)
    shape(wood,77.55,10.8,-3,8.2,.51,.95)
    bookDrum.position.set(77.55,7.86,-3.71)
    make(bookDrum,wood,0,0,0,2.97,2.97,.52,wheel)
    make(bookDrum,brass,0,0,.24,2.56,2.56,.28,wheel)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      make(bookDrum,wood,Math.cos(a)*1.46,Math.sin(a)*1.46,.02,2.94,.21,.19,cube,a)
      relief(bookDrum,'bolt',Math.cos(a)*2.64,Math.sin(a)*2.64,.45,.24,.41,.53,a+Math.PI/2)
    }
    relief(bookDrum,'hub',0,0,.27,1.35,1.35,.73)
    // A paired shutter physically parts over the central lancet.
    for(const sign of [-1,1]){
      make(shutters,wood,sign*.94,0,0,1.83,5.65,.36)
      for(let i=-2;i<=2;i++)relief(shutters,'grain',sign*.94,i*1.08,.22,1.79,1.04,.43)
      for(const y of [-2,2])relief(shutters,'iron',sign*.94,y,.29,1.86,.24,.71)
    }
    shutters.position.set(60,state('puzzle:shutters')||state('archive-open')?10.53:4.54,-7.5)
    for(let j=0;j<32;j++)
      make(dust,dustGold,57.7+(j*.813%4.6),.5+j*.719%6,-2.89,.029,.053,.035,cube,-.39)
    span(96.45,9.75,-3.95,2.21,3.41,5.16,.76,true)
    for(const [i,id] of (['shutters','hand','lampSeal'] as const).entries()){
      const f=area.fixtures.find(v=>v.id===id)!
      for(const sign of [-1,1])shape(brass,f.x+sign*.46,f.y+2.28,-1.84,.059,1.9,.09)
      const plaque=relief(staticMesh,id,f.x,f.y+2.98,-1.65,1.24,1.38,.76)
      const latch=relief(staticMesh,id,95.15,6.27+((i+1)%3)*1.36,-1.5,1.04,1.17,.62)
      catches.push({id,plaque,latch})
    }
    cloth(98.65,11.9,-2.35,1.42,4.07)
    cloth(93.65,11.9,-2.35,1.42,4.07)
    // Reading desk with leaves laid out under the lamp.
    shape(wood,100.67,5.62,-1.99,3.9,.2,.89)
    for(const x of [99.1,102.16])shape(wood,x,5.15,-1.99,.22,1,.68)
    for(const x of [99.87,100.5,101.45])relief(staticMesh,'roll',x,5.89,-1.81,.63,.33,.67)
  }

  const hearth=new T.Group(),records=new T.Group(),loftCopy=new T.Group()
  if(index===2){
    moving.add(hearth,records,loftCopy)
    shape(stone[1],35,.84,-2.68,1.93,.88,1.07)
    relief(staticMesh,'flue',35,.84,-2.11,1.42,.78,.62)
    for(const sign of [-1,1])make(hearth,bright,35+sign*.16,.85,-2.01,.18,.47,.16,cube,sign*.31)
    shape(wood,37.8,1.2,-2.63,2.23,.17,.81)
    for(const sign of [-1,1])shape(wood,37.8+sign*.78,.79,-2.56,.18,.79,.27)
    relief(records,'roll',37.66,1.57,-2.23,1.15,.54,.81)
    relief(loftCopy,'ledger',38.58,1.75,-2.33,.69,.91,.76)
    make(loftCopy,lampCore,36.97,1.67,-2.35,.24,.64,.21)
  }
  if(index===1||index===5){
    const x=index===1?44.15:54.68
    for(let i=0;i<3;i++)relief(staticMesh,'ashlar',x+i*.33,.77+i*.31,-2.7,1.51,.38,.6,-.37)
    relief(staticMesh,'iron',x+.45,.34,-2.68,2.1,.25,.64)
  }
  const pennants:{group:T.Group;x:number}[]=[]
  // A single dust batch at selected covered openings. Sparse enough to
  // leave both the player plane and the window silhouettes uninterrupted.
  const dustBays=[
    [[85,-2.78],[127,3.78]], [[68,10.53],[93,13.42]],
    [[97.77,8.87],[124,8.4]], [], [[103,10.2],[122,8.1]],
    [[29,11.2],[133,13.5],[163,14.3]], [[81,4.31]],
  ][index]
  const settling=new T.Group()
  if(dustBays?.length){
    moving.add(settling)
    for(const [x,y] of dustBays)for(let i=0;i<5;i++){
      make(settling,dustGold,x+Math.sin(x+i*7)*.74,y+.77*Math.cos(i*4+x),-4.17,.044,.051,.038)
    }
  }
  const runoff:{group:T.Group; x:number; y:number}[]=[]
  if (index===0) {
    // Deep lockups in the approach tunnel, behind its playable chain run.
    span(88.5,-7.36,-4.6,2.6,2.56,3.64,.54)
    lancet(88.5,-5.89,-7.9,1.55)
    ruin(100,-11,-2.2)
    for(const x of [73.5,88.5]){
      shape(shelterStone,x,-8.7,-4.55,4.3,4.7,.78)
      for(const side of [-1,1])relief(staticMesh,'brick',x+side*1.64,-8.74,-4.08,.92,4.14,.39)
      for(let k=-2;k<=2;k++)shape(rust,x+k*.46,-8.68,-3.91,.075,4.15,.12)
      for(const y of [-7.31,-9.95])relief(staticMesh,'iron',x,y,-3.74,2.46,.23,.47)
      relief(staticMesh,'flue',x,-6.03,-4,1.65,.77,.72)
      if(x<80)vessels(shape,rust,x-1.18,-11)
    }
  }
  if (index > 0) {
    for (const s of area.floors) {
      shape(s.oneWay ? wood : stone[0], s.x + s.w / 2, s.y + s.h / 2, -.34, s.w, s.h, 3.87)
      if (s.oneWay) {
        // Flush back ledger attaches the two brackets to the recessed wall.
        shape(timber,s.x+s.w/2,s.y-.54,-2.13,s.w-.32,.27,.54)
        for (const side of [-1,1]) {
          const x=s.x+s.w*.5+side*(s.w*.5-.29)
          shape(timber,x-side*.36,s.y-.36,-1.52,.19,1.19,.36,cube,-side*.72)
          shape(rust,x,s.y-.48,-1.82,.25,1.4,.32)
        }
        for (let x = s.x + .18; x < s.x + s.w - .1; x += 2.28) {
          shape(brass, x, s.y + .2, 1.69, .23, .16, .18, cube, -.34)
        }
      } else {
        const rows = Math.ceil(s.h / .66)
        for (let row = 0; row < rows; row++) {
          for (let off = 0; off < s.w - .06;) {
            const span = Math.min(s.w - off, 1.04 + random() * 1.19 - (!off && row % 2 ? .49 : 0))
            shape(stone[Math.floor(random() * 6)], s.x + off + span / 2, s.y + (row + .5) * s.h / rows, 1.66,
              span - .044, s.h / rows - .05, .13 + random() * .15)
            off += span
          }
        }
      }
      if(s.kind==='step'&&s.w>=2){
        for(const side of [-1,1]){
          const x=s.x+s.w*.5+side*(s.w*.5-.34)
          shape(stone[0],x,s.y-.48,-1.72,.58,1.18,.77)
          shape(stone[1],x,s.y-.12,-1.56,.78,.26,1.15)
        }
      }
      if (s.traversal==='slide' && index===2) {
        for(const x of [s.x+.16,s.x+s.w-.16])shape(wood,x,s.y+1.03,-1.2,.12,2.2,.21)
        relief(staticMesh,'iron',s.x+s.w*.5,s.y+.1,2.12,s.w,.18,.87)
      }
      if (s.kind !== 'wall') {
        edging(staticMesh,s.x,s.y+s.h,2.24,s.w,!!s.oneWay)
        if(s.h>=1.2) for(let i=0;i+1.6<s.w;i+=4.77){
          const w=Math.min(3.28,s.w-i)
          const variant=Math.floor(i/4.77+s.x)%4
          relief(staticMesh,index===3?'stain':variant===1?'ashlar':variant===2?'brick':'slab',s.x+i+w/2,s.y+s.h-.61,1.93,w,.71,.34)
        }
        shape(s.oneWay ? brass : stone[2], s.x + s.w / 2, s.y + s.h - .075, .09, s.w, .15, 4.06)
        if (!s.oneWay) for (let off = .04; off < s.w - .07; off += 2.27) {
          const width = Math.min(s.w - off - .035, 1 + .34 * Math.cos(s.x + off))
          shape(wetEdge, s.x + off + width * .5, s.y + s.h - .026, 2.14, width, .052, .13)
        }
      }
    }
    for (let x = -7; x < area.width + 12; x += 6.5 + random() * 9) {
      const y = index === 3 ? -8 + random() * 6 : 1 + random() * 4
      const z=-19-random()*7,w=4+random()*6,h=14+random()*12
      if(index===3){
        make(distant,farStone[0],x,y,z,w,h,3)
        make(distant,farStone[1],x,y+8.5,-19,4,.7,2)
      }else{
        // Sink the far wall below the lowest visible street. The parapet
        // and roof meet the wall even where the skyline changes height.
        const top=y+h*.33
        make(distant,farStone[0],x,top-19,z,w,38,3)
        make(distant,farStone[1],x,top,z,w+.42,.56,3.42)
        if(index!==5)make(distant,farStone[0],x,top+1.47,z,w*.48,2.65,1.78,bellShape)
      }
    }
    if (index === 1 && quayRipples) {
      for(const x of [22,24.95]){
        shape(wood,x,4.6,-1.66,.34,2.3,.45)
        relief(staticMesh,'hub',x,4.74,-1.37,.74,.74,.78)
      }
      shape(wood,23.45,5.17,-1.83,4.22,.27,.7)
      lantern(19.1,2.56,-2.31)
      // The quay's masonry frames the skyline and leaves the playable lane open.
      for (const [x, height, width] of [[5.1, 4.5, 2.2], [19.3, 3.9, 2.45]]) {
        shape(quayStone, x, height * .5 - .1, -4.5, width, height + .2, 2.2)
        shape(quayCut, x, 1.1, -3.33, width * 1.05, .17, .27)
        for (let i = 0; i < 4; i++)
          shape(stone[0], x + (i % 2 ? .21 : -.17), .53 + i * .88, -3.36, width * .78, .73, .15)
      }
      // Broken arch ends bear on surviving spandrels. Fit each stone to
      // its actual elliptical chord so the keystone cannot hang in space.
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const h=4.1+i*.69
          shape(stone[i],12.2+side*(6.55-i*.83),h/2,-6,.89,h,1.52)
        }
      }
      for (let i = 0; i < 17; i++) {
        if (i >= 5 && i <= 10) continue
        const angle=(i+.5)*Math.PI/17
        const dx=-7.2*Math.sin(angle), dy=4.05*Math.cos(angle)
        const chord=2*Math.sin(Math.PI/34)*Math.hypot(dx,dy)
        shape(i%4===1?quayCut:quayStone,12.2+Math.cos(angle)*7.2,
          3.15+Math.sin(angle)*4.05,-4.56,chord+.018,
          (i===4||i===11) ? .59 : .87,1.94,cube,Math.atan2(dy,dx))
      }
      for (const [x, width, height] of [[1.4, 5.4, 1.25], [4.65, 4.8, 1.74], [18.3, 3.8, 1.36], [21.8, 5.9, 1.45], [26.8, 5.4, .97]]) {
        shape(quayBank, x, .04, -2.41, width, height, 1.10, bellShape, -.065)
        const reeds = new T.Group()
        reeds.position.set(x, height * .5 - .12, -1.94)
        moving.add(reeds)
        plants.push({ group: reeds, x, y: 0 })
        for (let i = 0; i < 18; i++) {
          const dx = (random() - .5) * width * .89
          const h = .24 + random() * .91
          make(reeds, i % 4 ? quayReeds : vines, dx, .16 - Math.abs(dx) / width + h * .38,
            -random() * 1.21, .051, h, .064, cube, (random() - .46) * .73)
        }
      }
      // The drainage trough is below the walkway and in front of its stone face.
      const waterline = new T.Shape()
      waterline.moveTo(4.1, -.37)
      waterline.lineTo(7.8, -.19)
      waterline.lineTo(16.6, -.17)
      waterline.lineTo(20.8, -.28)
      waterline.lineTo(21.7, -.54)
      waterline.lineTo(17.9, -.79)
      waterline.lineTo(8.4, -.76)
      waterline.lineTo(5.6, -.65)
      waterline.closePath()
      const surface = new T.ShapeGeometry(waterline)
      shape(quayWater, 0, 0, 2.19, 1, 1, 1, surface)
      surface.dispose()
      shape(quayChannel, 14.3, -.78, 2.26, 13, .12, .28, cube, -.004)
      shape(quayChannel, 6.91, -.72, 2.24, 2.01, .12, .28, cube, -.055)
      shape(quayChannel, 21, -.65, 2.23, 1.14, .14, .28, cube, .095)
      for (const [x, span, y] of [[6.4, 1.32, -.39], [8.2, 1.9, -.51], [9.75, .91, -.27],
        [11.9, 2.6, -.35], [13, 1.38, -.63], [15.4, 1.42, -.48], [18.1, 2.05, -.59], [19.7, .8, -.36]]) {
        make(quayRipples, quayGlint, x, y, 2.21, span, .038, .025)
        if (span > 1.5) shape(quayGlint, x, -.056, 2.22, span * .6, .038, .088)
      }
      shape(rust, 7.34, 1.43, -1.88, .13, 2.86, .17)
      shape(rust, 7.60, 2.82, -1.87, .64, .09, .12)
      lantern(7.83, 2.52, -1.88, 9)
      // The wheel frames share a tie above the sluice, with a separate
      // cage bay. Keep the sight line to the low lift handle unobstructed.
      truss(42,5.76,-6.12,18,11)
      truss(59.9,9.4,-5.6,8.4,14)
      truss(88,11.5,-6,16,18)
      for(const x of [35,49,62,84,93,111]){
        lancet(x,x<80?2.94:4,-9.8,4.5)
      }
      for(const x of [36,52,62,81,99,115]){
        const y=x===81||x===99?-2.57:x===52?2.65:3.53
        lantern(x,y,-3,7.2)
      }
      for(const x of [42,71,93]) span(x,3.95,-8.8,6,4.8,14,.85)
      rotor(41, -.7, 5.1, 'mill-routed')
      rotor(51, -1.4, 3.4, 'mill-routed', 6)
      pipe([[28, 3, -5.1], [38, 3, -5.1], [44, 1, -5.1], [51, -.5, -5.1], [60, -.5, -5.1]], .29)
      pipe([[36, 2, -6.2], [45, .95, -6.2], [65, 1.36, -6.2], [78, -2.6, -6.2], [99, -2.6, -6.2]], .16,patina)
      for (const x of [24, 72, 88]) {
        shape(wood, x, x < 30 || x > 110 ? .56 : x < 80 ? 7.57 : -4.93, -1.45, 1.32, 1.13, 1.03)
        if (x > 30) cloth(x, x > 67 && x < 82 ? 13 : 5.8, -4, 1.1, 2.4)
      }
    } else if (index === 2) {
      archive()
    } else if (index === 3) {
      // Pressure Walk. The open mouths descend below the service floor.
      // Keep the pipe run above the guard's thrust and behind the controls.
      for(const [x,y] of [[10,6],[25,.9],[34,-2.3],[109,0]]) {
        span(x,y+2.8,-7,3.7,4.6,10,.68,true)
        lancet(x,y+3.8,-8.8,3.8)
        lantern(x-3.35,y+2.65,-3.9,7)
      }
      for (const [x,y,r] of [[44,-10,3.6],[54.8,-10,6],[65,-10,3.4],[83,-15,8],[97,-15,4.5]]) {
        spillway(x,y,r)
      }
      for(const [x,y] of [[42,-6.6],[50.3,-2.6],[60.9,-5.1],[66.6,-7.4],[74,-10],[88,-12.4],[100,-8.1]])
        lantern(x,y,-2.75,9)
      pipe([[46,2,-5],[47,-2.7,-5],[51,-3.5,-5],[55,-5.4,-5],[61,-6.2,-5],[65,-7.5,-5],[65,-11,-5]],.26,patina)
      pipe([[47,2,-5.5],[48,-3.4,-5.5],[51,-4.2,-5.5],[55,-6.1,-5.5],[61,-6.9,-5.5],[64,-8,-5.5],[64,-11,-5.5]],.095,brass)
      // Two half-round seams interrupt the broad hammered shell.
      for(const side of [-1,1]){
        shape(patina,55+side*.66,-4.3,-3.74,.095,11.64,.14,round)
        for(let j=0;j<4;j++)
          relief(staticMesh,'scale',55+side*.46,-.02-j*2.7,-3.48,.48,2.62,.36)
      }
      truss(55,2.26,-6.25,13,12.26)
      shape(brass,55,1.94,-4.64,2.51,.39,1.9)
      shape(patina,55,-4.3,-4.5,.97,11.7,1,round)
      for (const y of [-9.4,-7,-3.8,-.6,1.35]) {
        shape(rust,55,y,-4.5,1.14,.31,1.19,round)
        relief(staticMesh,'iron',55,y,-3.24,1.88,.24,.54)
      }
      relief(staticMesh,'hub',55,-5.46,-3.38,1.42,1.42,.41)
      for(const x of [54.4,55.6])relief(staticMesh,'scale',x,-8.33,-3.6,.55,2.23,.34)
      rotor(97.2, -13.82, .63, 'cistern-hoist', 4, -1.05)
      shape(rust, 97.2, -14.45, -1.65, 1.45, 1.12, .64)
      pipe([[97.2, -13.82, -1.73], [101.6, -13.82, -1.73], [105.05, -11.89, -1.73], [105.05, -2.45, -1.73]], .065)
    } else if (index === 4) {
      for (const [x, y, w] of [[8, 2, 8], [22, 4, 10], [38, 7, 8], [53, 9, 11], [94, 7, 8], [112, 9, 7], [135, 10, 11]]) {
        shape(stone[0], x, y, -7, w, 12, 2.5)
        shape(stone[2], x, y + 5, -5.6, w + .4, .28, 1)
        relief(staticMesh,'brick',x-w*.37,y+1.75,-5.5,1.69,3.24,.31)
        shape(stone[4], x, y + 7, -6.4, w * .7, 2.6, 1.7, bellShape)
        span(x, y + .8, -5.3, w * .32, 3.8, 6, .48)
        tracery(shape, stone, x, y + .22, -5.68, 3)
        if(x!==22&&x!==53&&x!==112)cloth(x - w * .29, y + 2.9, -3.6, 1.33, 3.9)
        if(x===8||x===53||x===94)continue
        shape(stone[1], x, y - .48, -4.34, w, .36, 1.48)
        shape(stone[2], x, y + .19, -4.34, w, .12, .31)
        for (let i = 0; i < w; i++) {
          shape(stone[2], x - w * .5 + i + .5, y - .08, -4.34, .105, .51, .116, round)
          shape(stone[1], x - w * .5 + i + .5, y - .891, -4.34, .29, .54, .51, bellShape, Math.PI)
        }
      }
      truss(71.4,4.53,-4.4,7.83,7.73)
      span(77.6,1.78,-10,5.8,6.32,8,.91,true)
      for(const x of [73.8,77.6,81.4])lancet(x,2.8,-12,4.9)
      // A recessed arcade supports the broken return of the court stair.
      span(84.72,-2.49,-6.2,4.3,1.62,8,.73)
      shape(stone[0],82.45,-1.33,-5.8,6.22,.74,1.44)
      shape(stone[4],87.62,.34,-6.4,5.2,2.86,1.74)
      lantern(74.8,1.34,-3.11,8)
      lantern(84.3,4.84,-2.85,7)
      ruin(64,-3.2,-3.24)
      shape(stone[0],77,-3,-3.7,4.24,.43,2.1)
      relief(staticMesh,'slab',77,-2.37,-2.73,3.44,.72,.48)
      relief(staticMesh,'wedge',77.91,.91,-2.66,.87,1.37,.57,-.38)
      shape(stone[2], 77, -2, -3.7, 3.8, 1.9, 1.8)
      shape(stone[2], 77.3, .9, -3.5, 1.45, 4.4, 1.45, cube, -.38)
      shape(stone[1], 79.5, 1.6, -3.3, 3.2, .73, .9, cube, -.52)
      shape(stone[2], 80.8, -1.2, -3.35, 1.25, 1.62, 1.17, bellShape, -.43)
    } else if (index === 5) {
      moving.add(weightChain,families,barred)
      for(const side of [-1,1]) make(barred,wood,8.04,4.56,1.64,.28,3.04,.31,cube,side*.42)
      make(barred,brass,8.04,4.56,1.83,.36,.36,.08,cube,.785)
      for(const c of chains) {
        const head=c.top+1.24
        shape(wood,c.x,head,-1,2.3,.28,1.8)
      }
      // An older, pale stair scar cuts diagonally through the military facing.
      span(38,3.2,-3.85,3.2,3.9,4,.86,true)
      for(let i=0;i<10;i++){
        const x=34.8+i*.64,y=.28+i*.54
        shape(stone[i%2?2:4],x,y,-2.6,.69,.47,.91)
        shape(wetEdge,x,y+.24,-2.13,.76,.06,.11)
      }
      for(const x of [34.7,35.15,35.6])shape(warmMetal,x,1.53,-1.62,.26,.26,.33,round)
      // Keep the upper chain landings clear of foreground masonry.
      ruin(17.4,0,-2.64)
      ruin(47,0,-2.43)
      truss(70,11.94,-6.58,16,12)
      truss(103,5.1,-6.35,13,8.1)
      cloth(32.9,16,-3.4,2,4.1)
      lantern(32.7,14.8,-2.2,4)
      for(const x of [16,25,34,43,52]) {
        span(x,-4.3,-5.2,3.9,3.3,6,.8)
        lantern(x,-5.3,-2.44,3.45)
        for(let j=0;j<3;j++) shape(stone[j],x,-7.33+j*.23,-2.5,2.85-j*.16,.215,1.1)
      }
      pipe([[20,-4,-4],[36,-4,-4],[40,-5,-4],[54,-5,-4]],.4)
      rotor(38,-4.5,1.58,'tomb-dry')
      for(const x of [25,53,67]) {
        span(x,7.8,-7,6,6,15,.85)
        shape(stone[2],x-6.45,4.5,-4.7,1.1,17,1.6)
        lantern(x-6.45,2.6,-3.4,3.75)
      }
      for(const x of [23,40]) {
        for(let i=0;i<4;i++) shape(wood,x+i*.4,1,-2.2,.21,2+i*.23,.36,cube,.38)
        shape(rust,x+.55,.85,-1.99,2.4,.23,.28)
        relief(staticMesh,'iron',x+.55,.85,-1.81,2.4,.23,.58)
        for(let j=0;j<4;j++) relief(staticMesh,'splinter',x+j*.4-.23,1.69+j*.08,-1.95,1.25+j*.18,.19,.54,1.95)
      }
      rotor(71,4.75,5.55,'drum-start',12,-5.75)
      rotor(63,2.8,2.47,'stage-up',7,-4.8)
      for(let i=0;i<17;i++) make(weightChain,oxidized,65.4,12-i*.44,-4.04,i%2?.184:.081,.32,.17,wheel)
      make(weightChain,stone[1],65.4,4.08,-3.24,1.85,2.31,1.68)
      for(const y of [3.12,4.85]) make(weightChain,brass,65.4,y,-3.21,2.05,.26,1.84)
      for(let i=0;i<3;i++){
        const x=58.3+i*.82,h=i===1?1.18:1.76
        make(families,wood,x,h*.4,-2.25,.66,h*.76,.49,bellShape)
        make(families,stone[3],x,h*.88,-2.25,.48,.48,.51,round)
        make(families,brass,x,h*.66,-1.97,.54,.09,.12)
      }
      for(const x of [59,70,78]) lantern(x,3.72,-2.86,4.6)
      for (const x of [16, 82, 113, 129, 147, 166])
        span(x, x > 118 ? 14 : 4.2, -5.7, x > 118 ? 6.4 : 4.3, 6.1, 16, 1.02)
      truss(147,18,-4.95,13.65,9.5)
      for(const x of [136,144,147,150,159,168])lancet(x,13.62,-12.5,6.7)
      for(const side of [-1,1]){
        const x=147+side*2.48
        shape(rust,x,17.71,-3.61,.41,1.54,2.28)
        relief(staticMesh,'hub',x,17.65,-2.43,.47,.47,.71)
      }
      shape(timber,147,17.15,-3.63,6.86,.74,1.83)
      for (const x of [122, 161, 174]) shape(stone[4], x, 9, -6.9, 1.9, 28, 2.2)
      for (const x of [130, 139, 155, 167]) {
        span(x, 11.3, -10.4, 3.2, 7.7, 9, .71, true)
        shape(stone[4], x, 8.1, -11.2, 7.6, 1.6, .7)
        for (const off of [-2.6, 2.6]) {
          shape(stone[0], x + off, 14.1, -8.8, .36, 8.7, .53)
          shape(stone[2], x + off, 10.5, -8.7, .45, .23, .66)
        }
      }
      for (const x of [128.7, 143.7, 154.6, 163.8]) lantern(x, 10.5, -3.9, 4.1)
      for (const x of [139.9, 151.3]) {
        shape(timber,x,14.55,-4.5,.43,10.1,.69)
        for (let i = 0; i < 22; i++) {
          const vertical = i % 2 === 0
          shape(oxidized, x, 19.5 - i * .46, -5.26, vertical ? .147 : .068, .26, .135, wheel)
        }
      }
      const bell = new T.Group()
      bell.position.set(147, 15, -3.2)
      moving.add(bell)
      chamberBell = bell
      make(bell, rust, 0, 0, 0, 3.22, 4.02, 1.82, bellShape)
      make(bell, brass, 0, -2, 0, 3.29, .24, 1.88, round)
      make(bell, brass, 0, -2.36, 0, .34, .83, .34, round)
      for(const y of [-1.68,-1.44])make(bell,patina,0,y,0,3.17+y*-.04,.09,1.91,round)
      relief(bell,'hub',0,-.48,1.62,1.09,1.09,.65)
      rotor(160, 8.1, 2.15, 'flood-stopped', 10)
      pipe([[87, 1, -4.7], [103, 1, -4.7], [113, -2, -4.7], [125, -2, -4.7], [133, 2, -4.7], [143, 8, -4.7], [162, 8, -4.7]], .38,patina)
    }
  }
  if (index===6) {
    for(const x of [11.89,13.21])shape(timber,x,.78,-1.22,.19,1.56,.4)
    shape(wood, 39.8, 8.45, -1.65, 15.4, .27, 1.25)
    for (const { x, top } of chains) {
      const end = top + .9
      shape(rust, x, (8.45 + end) / 2, -.35, .13, 8.45 - end, .13)
    }
    for (const s of area.floors) if (s.traversal)
      shape(warmMetal, s.x + s.w / 2, s.y + (s.traversal === 'slide' ? .06 : s.h - .14), 1.91, s.w * .84, .11, .15)
  }
  dressDistrict(index,{
    staticMesh,shape,stone,farStone,soot,timber,rust,mineral,
    span,truss,ruin,lantern,lancet,cloth,bookcase,
    skyline:(...args)=>make(distant,...args),
  })

  const gateMeshes = area.gates.map(gate => {
    if (index === 0) return undefined
    const group = new T.Group()
    group.position.set(gate.solid.x + .45, gate.solid.y, 0)
    moving.add(group)
    const h = gate.solid.h
    if (index===2 || index===3 || index===5) for(let y=1;y<h-.4;y+=2.4)
      relief(group,'iron',0,y,1.67,.73,.24,.71)
    if (gate.style === 'cracked') {
      make(group, stone[2], 0, h / 2, 0, .86, h, 3.4)
      for (let i = 0; i < 4; i++) make(group, rust, -.13 + i % 2 * .28, .35 + h * i / 4, 1.73, .085, h / 3.45, .085, cube, i % 2 ? .54 : -.5)
    } else {
      const wooden = gate.style === 'wood'
      for (let i = -1; i <= 1; i++) {
        make(group, wooden ? wood : rust, i * .266, h / 2, 0, wooden ? .25 : .143, h, 2.92)
        make(group, warmMetal, i * .266, .156, 1.45, .107, .29, .112, bellShape, Math.PI)
      }
      for (let y = .35; y < h; y += .8) {
        make(group, brass, 0, y, 0, .77, .135, 3.1)
        for (const side of [-1, 1]) make(group, warmMetal, side * .265, y, 1.56, .079, .079, .051)
      }
    }
    return {group,lock:gate.style==='cracked'?undefined:gateLock(group,1.738)}
  })
  // The same travel drives the collision deck, the return weight and the sheave.
  const balances=(area.lifts??[]).map(lift=>{
    const pulley=new T.Group(),weight=new T.Group(),rope=new T.Group()
    moving.add(pulley,weight,rope)
    const x=lift.x+lift.w-.16,y=lift.top+3.3
    pulley.position.set(x+.6,y,-2)
    make(pulley,brass,0,0,0,1.25,1.25,.32,wheel)
    for(let i=0;i<4;i++)make(pulley,rust,0,0,.04,1.26,.095,.13,cube,i*Math.PI/4)
    make(pulley,warmMetal,0,0,.13,.23,.23,.25)
    shape(wood,x+.6,y+.72,-2.42,3.2,.32,1.06)
    weight.position.set(x+1.2,0,-2)
    make(weight,stone[2],0,0,0,1.06,1.38,.93)
    for(const h of [-.51,.51])make(weight,brass,0,h,0,1.16,.14,1)
    make(weight,rust,0,0,.51,.25,1.38,.14)
    rope.position.set(x,0,-2)
    make(rope,brass,0,0,0,.085,1,.085)
    const back=new T.Group()
    moving.add(back)
    make(back,rust,0,0,0,.1,1,.1)
    back.position.set(x+1.2,0,-2)
    return (top:number)=>{
      const travel=top-lift.bottom
      pulley.rotation.z=-travel/.6
      weight.position.y=y-1.6-travel
      rope.position.y=(top+y)/2
      rope.scale.y=y-top
      back.position.y=(weight.position.y+y)/2
      back.scale.y=y-weight.position.y
    }
  })
  const lifts = (area.lifts ?? []).map(lift => {
    const group = new T.Group()
    moving.add(group)
    group.position.set(lift.x + lift.w / 2, lift.bottom, 0)
    edging(group,-lift.w/2,0,2.31,lift.w,true)
    if(lift.id==='book-cradle'){
      relief(group,'iron',0,-.245,2.32,lift.w-.35,.17,.84)
      for(const side of [-1,1]){
        relief(group,'hub',side*1.43,.28,-1.26,.34,.34,.74)
        relief(group,'grain',side*1.17,.37,-1.38,.91,.16,.61,side*.76)
      }
    }
    make(group, wood, 0, -.16, -.05, lift.w, .32, 3.6)
    make(group, brass, 0, -.23, 1.83, lift.w, .15, .19)
    for (const sign of [-1, 1]) {
      make(group, rust, sign * (lift.w / 2 - .16), .67, -1.51, .12, 1.62, .16)
      shape(rust, lift.x + lift.w / 2 + sign * (lift.w / 2 - .16), (lift.top + lift.bottom) / 2 + 1.5,
        -1.58, .07, lift.top - lift.bottom + 9, .075)
    }
    return group
  })
  const bridges = (area.bridges ?? []).map(({ solid, flag }) => {
    const group = new T.Group()
    moving.add(group)
    group.position.set(solid.x, solid.y, 0)
    edging(group,0,solid.h,2.11,solid.w,true)
    make(group, wood, solid.w / 2, solid.h / 2, 0, solid.w, solid.h, 3.8)
    make(group, brass, solid.w / 2, solid.h / 2, 1.91, solid.w, .12, .11)
    for (let x = .2; x < solid.w; x += .76) make(group, brass, x, solid.h / 2, 1.97, .19, .14, .14)
    // The shut span is bundled at its hinge. A diagonally rotated full
    // deck used to cut through other lanes, complete with playable edging.
    const stowed=new T.Group()
    if(index!==2 && flag!=='cradle-catch' && flag!=='rescue-stair'){
      moving.add(stowed)
      stowed.position.set(solid.x,solid.y+.21,-4.44)
      make(stowed,soot,0,0,-.18,1.23,1.55,.52)
      for(let i=-1;i<=1;i++)make(stowed,timber,i*.23,0,.17,.19,1.32,.33,cube,i*-.08)
      for(const y of [-.44,.44])relief(stowed,'iron',0,y,.38,1.04,.19,.37)
      relief(stowed,'hub',0,0,.39,.44,.44,.45)
    }
    return {group,stowed,flag}
  })
  const water = (area.water ?? []).map(pool => {
    const mesh = new T.Mesh(cube, waterMaterial)
    // Reflecting band and the dark body travel together with the puzzle.
    // The front edge remains behind solid floor faces.
    const surface = new T.Group()
    surface.position.set(pool.x + pool.w / 2, pool.high, 0)
    moving.add(surface)
    mesh.scale.set(pool.w, .115, 2.7)
    surface.add(mesh)
    const depth = Math.abs(pool.high - pool.low) + 1
    make(surface, deepWater, 0, -depth / 2, -2.22, pool.w, depth, .19)
    // Broken reflections cluster below the openings. Keep the dark pools clear.
    const ripple=new T.Group()
    surface.add(ripple)
    for (let i = 0; i < pool.w; i++) {
      const x = (i%3-1)*pool.w*.29 + Math.sin(i*2.7)*1.56
      make(ripple, quayGlint, x, -.11 - .69 * ((i * .732) % 1), -2,
        .37 + .33 * (1 + Math.cos(i * 2)), .048, .12)
    }
    for(let i=1.8;i<pool.w-1.6;i+=5.67)
      relief(surface,'wave',i-pool.w*.5,-.096,-1.81,3.35,.16,.56)
    emphasize(mesh, 'water', 0)
    if(index!==3)shape(stone[4], pool.x + pool.w / 2, (pool.high + pool.low) * .5, -6.8, pool.w, Math.abs(pool.high - pool.low) + .5, .4)
    return {surface,ripple}
  })

  const puddles = (area.wet ?? []).map(pool => {
    const mesh = new T.Mesh(cube, waterMaterial)
    mesh.scale.set(pool.w, .035, 2.1)
    mesh.position.set(pool.x + pool.w / 2, pool.y + .028, -.11)
    moving.add(mesh)
    emphasize(mesh, 'water', 0)
    return { mesh, flag: pool.after }
  })
  const markers = new Map<string, T.Group>()
  const highlights = new Map<string, Emphasis[]>()
  const controls = new Map<string, {
    pose:ReturnType<typeof controlModel>, puzzleKey:string, result?:string, flag?:string
  }>()
  const trim = new Map<string, ReturnType<typeof relief>>()
  const people = new Map<string, PersonRig>()
  const motes: T.Mesh[] = []
  function marker(f: Fixture) {
    if (f.kind === 'gear') return
    if (f.person) {
      const figure = new PersonRig(f.person, f.person === 'radan' && f.id !== 'bridgeRadan' && state('rival-worn'),
        f.person === 'radan' && f.id !== 'bridgeRadan' && state('rival-unhelmed'))
      figure.root.position.set(f.x, f.y, -.46)
      moving.add(figure.root)
      relief(figure.root,'shade',0,-.03,2.84,.97,.094,.25)
      people.set(f.id, figure)
      return
    }
    const g = new T.Group()
    g.position.set(f.x, f.y, -.67)
    moving.add(g)
    markers.set(f.id, g)
    const mark = (mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) =>
      make(g, mat, x, y, z, w, h, d, cube, r)
    const part = (parent: T.Group, mat: T.Material, kind: EmphasisKind, x: number, y: number, z: number, w: number, h: number, d: number) => {
      const { mesh, mark } = focusPart(parent, mat, kind, x, y, z, w, h, d)
      if (!highlights.has(f.id)) highlights.set(f.id, [])
      highlights.get(f.id)!.push(mark)
      return mesh
    }
    if(f.flag==='ossuary-cache') for(let i=0;i<4;i++) mark(i%2?warmMetal:wood,.6,.3+i*.46,0,.88,.37,.5,-.23)
    if(f.seam){
      relief(g,'brick',0,1.1,-1.52,1.72,2.2,.44)
      for(const side of [-1,1]){
        mark(chalk,side*.117,1.36,-1.43,.046,.66,.05,-.29)
        mark(warmMetal,side*.29,.13,-1.31,.53,.045,.08,.11)
      }
      const group=new T.Group()
      group.position.set(.55,1.96,-1.4)
      g.add(group)
      make(group,clan[0],0,-.42,0,.25,.83,.09)
      make(group,paper,0,-.69,.055,.26,.083,.08)
      pennants.push({group,x:f.x})
      trim.set(f.id,relief(g,'strap',.56,1.94,-1.17,.41,.125))
      part(g,brass,'interactable',.56,1.94,-1.29,.28,.11,.11)
      return
    }
    if(f.id==='garthFire'||f.id==='garthRest'||f.id==='millRest'||f.id==='slingRest'){
      trim.set(f.id,relief(g,'studFace',0,.67,-1.06,.354,.354))
      part(g,brass,'interactable',0,.65,-1.22,.33,.17,.19)
      return
    }
    if (index===2 && (f.id==='binding'||f.id==='charter')) {
      relief(g,'roll',0,1.52,.11,.83,.45,.86)
      part(g,sealPaper,'collectible',0,1.18,.12,.33,.083,.1)
    }
    if (f.kind === 'folio') {
      relief(g,'shade',0,.025,.21,1.07,.108,.89)
      trim.set(f.id,relief(g,'leaf',0,.833,.273,.65,.512))
      mark(stone[2], 0, .31, -.23, .81, .62, .67)
      part(g, sealPaper, 'collectible', 0, .71, 0, .65, .16, .5).rotation.z = -.13
      part(g, warmMetal, 'collectible', .15, .81, .20, .085, .24, .11)
      for (let i = 0; i < 3; i++) {
        const fleck = new T.Mesh(cube, dustGold)
        g.add(fleck)
        motes.push(fleck)
      }
      lantern(f.x - .55, f.y + 1.14, -1.43, 4)
    } else if (f.kind === 'control') {
      controls.set(f.id,{
        pose:controlModel(g,f,make), puzzleKey:'puzzle:'+f.id,
        result:area.puzzles?.find(p=>p.id===f.puzzle)?.result, flag:f.flag?.replace(/^~/,'')
      })
    } else if (f.kind === 'clamp') {
      // Warehouse stop is mounted on the near face of the breakable gate.
      if(area.gates.some(gate=>gate.style==='cracked'&&gate.id===f.flag))g.position.z=1.84
      relief(g,'shade',0,.94,.01,.758,.99,.91)
      trim.set(f.id,relief(g,'fault',0,.94,.425,.498,.716))
      mark(rust, 0, .94, .13, .54, .8, .32)
      part(g, warmMetal, 'interactable', .02, 1, .31, .11, .48, .055).rotation.z = .73
      mark(chalk, -.07, .93, .31, .071, .36, .041, -.41)
      mark(rust, 0, 1.73, .02, .13, .91, .14)
    } else if (f.kind === 'salve') {
      relief(g,'shade',0,.021,.144,.81,.087,.88)
      trim.set(f.id,relief(g,'studFace',0,.514,.139,.298,.297))
      mark(stone[2], 0, .18, -.13, .54, .36, .46)
      part(g, chalk, 'collectible', 0, .46, 0, .22, .22, .16).rotation.z = .25
      mark(brass, 0, .61, 0, .13, .093, .126)
    } else if (f.kind === 'inscription') {
      trim.set(f.id,relief(g,'strap',0,1.215,.117,.57,.131))
      mark(stone[1], 0, .7, -.1, .58, 1.41, .34)
      for (let i = 0; i < 3; i++) mark(chalk, 0, 1.04 - i * .125, .087, .29 - i * .014, .036, .032)
    } else if (f.kind==='exit') {
      trim.set(f.id,relief(g,'lock',.215,1.046,-.03,.294,.413))
      for (const side of [-1, 1]) mark(stone[2], side * .51, .94, -.14, .22, 1.88, .37)
      mark(stone[1], 0, 1.99, -.16, 1.28, .23, .42)
      mark(wood, 0, .91, -.28, .76, 1.66, .15)
      mark(warmMetal, .23, .99, -.14, .12, .16, .085)
    } else {
      trim.set(f.id,relief(g,'studFace',0,1.12,.064,.39,.39))
      mark(stone[2], 0, .72, -.2, .31, 1.41, .4)
      mark(chalk, .11, 1.25, .04, .39, .082, .11)
    }
  }
  area.fixtures.forEach(marker)
  const lampsInRoom: T.PointLight[] = []
  root.traverse(node => { if (node instanceof T.PointLight) lampsInRoom.push(node) })
  const sparks = new T.Group()
  moving.add(sparks)
  for (const { position: { x, y, z } } of lampsInRoom) {
    if (index !== 0 && index !== 2 || index === 0 && x === 46) continue
    for (let j = 0; j < 3; j++) make(sparks, j === 1 ? bright : lampEmber,
      x + Math.sin(x + j * 4) * .184, y + .48 + j * .21, z - .31, .04, .086, .037, cube, -.29)
  }
  const lamps = area.checkpoints.map(cp => {
    relief(staticMesh,'shade',cp.x,cp.y-.04,2.33,1.11,.13,.25)
    shape(stone[2], cp.x, cp.y + .31, -1.39, .64, .61, .72)
    shape(brass, cp.x, cp.y + .67, -1.39, .48, .12, .47)
    shape(brass, cp.x, cp.y + 1.13, -1.39, .45, .10, .42)
    for (const side of [-1, 1]) shape(rust, cp.x + side * .19, cp.y + .9, -1.18, .045, .47, .065)
    return { cp, ...focusPart(moving, lampCore, 'checkpoint', cp.x, cp.y + .9, -1.31, .21, .34, .23) }
  })
  for (const [parent, batch] of batches) {
    for (const [material, geometries] of batch) {
      const combined = mergeGeometries(geometries)
      if (combined) {
        const mesh = new T.Mesh(combined, material)
        parent.add(mesh)
        if (material === wood || material === timber) emphasize(mesh, 'timber', 0)
        else if (material === rust || material === brass || material === patina || material === warmMetal || isHardwareMetal(material)) emphasize(mesh,'metal',0)
        else if (material === vines || material === quayReeds) emphasize(mesh, 'growth', 0)
        else if (material === quayWater || material === quayGlint || material === deepWater) emphasize(mesh, 'water', 0)
        else if (clan.includes(material as T.MeshLambertMaterial)) emphasize(mesh, 'fabric', 0)
      }
      geometries.forEach(geometry => geometry.dispose())
    }
  }
  // Only the nearest three static lamps need real-time falloff. All lamp
  // meshes remain visible. Keeping a fixed count avoids shader recompiles.
  for (const lamp of lampsInRoom) lamp.removeFromParent()
  const lights = Array.from({length: Math.min(3, lampsInRoom.length)}, () => {
    const lamp = new T.PointLight()
    root.add(lamp)
    return lamp
  })
  let lastCell = Infinity
  return {
    update(time: number, dt: number, cameraX: number, liftTops: number[], waterTops: number[],
      flash: number, focus: (fixture: Fixture) => number, reduced: boolean, playerX: number, showsPerson: (fixture: Fixture) => boolean,
      playerY: number, playerSpeed: number, shelter: number, weather: boolean, particles: boolean,
      discovered: (f: Fixture) => boolean, heightOf: (load: NonNullable<Area['loads']>[number]) => number,
      ringing: (id: string) => boolean, stage: TowerStage, warning: number, speech?: SpeakingPose, grille=1, selectedChain?: TraversalChain, held=false, nearGate?:string) {
      for(const {group,x} of pennants)if(Math.abs(cameraX-x)<18)
        group.rotation.z=.19+(weather ? .17 : .035)*Math.sin(time*2.24+x)
      if(index===2){
        hearth.visible=state('garth-fire')
        records.visible=state('ledger-copy')
        loftCopy.visible=state('archive-shelter')
      }
      if(catches.length){
        bookDrum.rotation.z=-(liftTops[0]+2)/2.64
        const lit=state('archive-open')||state('puzzle:shutters')
        shutters.position.y+=((lit?10.53:4.54)-shutters.position.y)*(1-Math.exp(-5*dt))
        foldedBrace.visible=!state('stack-fallen')
        foldedWalk.visible=!state('catalogue-walk')
        shafts.visible=shutters.position.y>5
        shafts.position.y=shutters.position.y-10.53
        dust.visible=particles&&lit&&Math.abs(cameraX-60)<18
        dust.position.set(.29*Math.sin(time*.57),.36*Math.cos(time*.71),0)
        for(const {id,plaque,latch} of catches){
          const held=state('archive-open')||state('puzzle:'+id)
          plaque.intensity=held?.56:.77
          latch.intensity=held?.74:.53
          latch.position.x=held?94.64:95.15
          plaque.rotation.z=held?Math.PI/12:0
        }
      }
      if(dustBays?.length){
        settling.visible=particles && dustBays.some(([x])=>Math.abs(cameraX-x)<19)
        settling.position.set(.19*Math.sin(time*.59),.14*Math.cos(time*.73),0)
      }
      for(const {group,x,y} of runoff){
        const phase=(time*.37+x*.47)%1
        group.visible=particles&&phase<.29&&Math.abs(cameraX-x)<17
        group.position.set(x,y-phase*phase*31,-4.42)
      }
      sparks.visible = particles
      sparks.position.set(.071 * Math.sin(time * 2), .12 * Math.sin(time * 2.64), 0)
      if (Math.round(cameraX) !== lastCell) {
        lastCell = Math.round(cameraX)
        lampsInRoom.sort((a, b) => Math.abs(a.position.x - lastCell) - Math.abs(b.position.x - lastCell))
        lights.forEach((light, i) => light.copy(lampsInRoom[i]))
      }
      // Fade a source down at the boundary where it trades places with
      // another bracket. This prevents a hard lighting change during a pan.
      // Flicker belongs to a particular lamp, independent of pool slot.
      if (lights.length) {
        const limit = lampsInRoom.length>lights.length ? Math.abs(lampsInRoom[lights.length].position.x - cameraX) : Infinity
        lights.forEach((light, i) => {
          const distance = Math.abs(light.position.x - cameraX)
          const flutter=reduced||!particles ? 1 : 1+.036*Math.sin(time*4.3+light.position.x)*Math.sin(time*2.1)
          light.intensity = lampsInRoom[i].intensity * flutter * T.MathUtils.smoothstep(limit - distance, 0, 3)
        })
      }
      original?.animate(time, cameraX, state('courtyard'), flash, dt, stage, warning, reduced, nearGate==='courtyard')
      if(index===5){
        families.visible=state('passage-open')
        barred.visible=state('passage-shut')
        if(state('drum-start')) slipped=Math.min(1,slipped+dt*1.18)
        weightChain.position.y=-2.72*slipped*slipped
      }
      if (chamberBell) chamberBell.rotation.z = stage === 2 || stage === 3 ? Math.sin(time * 1.55) * .028 : 0
      distant.position.x = cameraX * .085
      farStone.forEach(material => { material.emissiveIntensity = flash * .46 })
      if (quayRipples) quayRipples.position.x = Math.sin(time * .93) * .17
      for (const plant of plants) {
        const wind = weather ? Math.sin(time * 1.28 - plant.x * .24) * (shelter ? .045 : .19) : 0
        const bend = Math.abs(playerY - plant.y) < 1.05 ?
          Math.max(0, 1 - Math.abs(playerX - plant.x) / 1.45) * Math.max(-.46, Math.min(.46, playerSpeed * -.085)) : 0
        plant.group.rotation.z += (wind + bend - plant.group.rotation.z) * (1 - Math.exp(-7 * dt))
      }
      loads.forEach(({ group, load, cables }) => {
        const height = heightOf(load)
        group.position.y = height
        group.position.z = height <= load.y ? -1.76 : -.36
        const top = load.start + 3.9
        for (const rope of cables) {
          rope.visible = height > load.y
          rope.position.y = (height + top) / 2 + .34
          rope.scale.set(.082, top - height, .082)
        }
      })
      for(let i=0;i<pendulums.length;i++){
        const selected=chains[i]===selectedChain
        pendulums[i](time,dt,selected,held&&selected,reduced)
      }
      bells.forEach(({ group, id }) => {
        const angle = ringing(id) ? Math.sin(time * 7.1) * .21 : 0
        group.rotation.z += (angle - group.rotation.z) * (1 - Math.exp(-14 * dt))
      })
      gateMeshes.forEach((mesh, i) => {
        if (!mesh) return
        const {group,lock}=mesh
        const gate = area.gates[i]
        const open = state(gate.id)
        lock?.(open,nearGate===gate.id)
        if(gate.id==='quay-latch'&&!open){
          group.position.y=grille*5.52
          return
        }
        if(gate.id==='quay-latch'&&open){group.position.y=5.52;return}
        if (gate.style === 'cracked') group.visible = !open
        const height = gate.solid.y + (open ? gate.solid.h + .3 : 0)
        group.position.y += (height - group.position.y) * (1 - Math.exp(-9 * dt))
      })
      lifts.forEach((group, i) => { group.position.y = liftTops[i]; balances[i](liftTops[i]) })
      bridges.forEach(({group,stowed,flag}) => {
        group.visible=state(flag)
        stowed.visible=!group.visible
      })
      water.forEach(({surface,ripple}, i) => {
        surface.position.y = waterTops[i]
        ripple.position.x = particles ? Math.sin(time*1.17+i)*.18 : 0
        ripple.position.y = particles ? Math.sin(time*2.2+i)*.042 : 0
      })
      puddles.forEach(({ mesh, flag }) => { mesh.visible = !flag || state(flag) })
      props.forEach(prop => {
        if (!prop.flag || state(prop.flag)) prop.group.rotation.z += dt * prop.spin
      })
      poweredMarks.forEach(({ part, flag }) => { part.strength = state(flag) ? .46 : 0 })
      area.fixtures.forEach(f => {
        const figure = people.get(f.id)
        if (figure) {
          figure.root.visible = showsPerson(f)
          if (figure.root.visible) {
            const braced = f.id === 'winchRadan' && state('radan-holds')
            const speaking = speech && speech.speaker === f.person && Math.abs(speech.x - f.x) < .5 ? speech.time : 0
            const cover=index<6?roomAt(index,f.x,f.y).shelter:shelter
            figure.weather(weather?[1,.28,0][cover]:0,dt)
            figure.pose(time + f.x * .07, focus(f) === 1, braced || playerX <= f.x ? -1 : 1, braced, speaking)
          }
        }
        const marker = markers.get(f.id)
        if (marker) marker.visible = discovered(f) &&
          !(f.kind === 'clamp' && f.flag && state(f.flag)) &&
          !(f.kind === 'folio' && state('folio')) &&
          !(f.kind === 'salve' && state(f.id))
        if(!marker?.visible)return
        const parts = highlights.get(f.id)
        const strength = focus(f)
        if(parts)for(const part of parts)part.strength=strength
        const accent=trim.get(f.id)
        if(accent)accent.intensity=fittingLight(strength,Boolean(f.flag&&state(f.flag)))
        const control=controls.get(f.id)
        if(control){
          const engaged = f.soundAt ? ringing(f.id) : state(control.puzzleKey) ||
            Boolean(control.result && state(control.result)) || Boolean(control.flag && state(control.flag))
          control.pose(dt,engaged,strength)
        }
        if (f.kind === 'folio') {
          motes.forEach((mote, i) => {
            const age = (time * .31 + i / 3) % 1
            mote.visible = strength > 0 && particles
            mote.position.set(Math.sin(age * 5 + i * 2) * .35, .8 + age * .72, .32 + i * .035)
            mote.rotation.z = age * 4 + i
            mote.scale.setScalar((reduced ? .045 : .068) * Math.sin(age * Math.PI))
          })
        }
      })
      lamps.forEach(({ cp, mesh, mark }) => {
        const active = state('checkpoint:' + cp.id)
        mesh.material = active ? lampCore : lampEmber
        const ember = reduced ? 1 : .84 + Math.sin(time * 2.6 + cp.x) * .16
        mesh.scale.set(active ? .21 : .115, active ? .34 : .12 * ember, .23)
        mesh.position.y = cp.y + (active ? .9 : .79)
        mark.strength = active ? .85 : .28
      })
    },
    reset() {
      original?.reset(state('courtyard'))
      gateMeshes.forEach((mesh, i) => {
        if (mesh) mesh.group.position.y = area.gates[i].solid.y + (state(area.gates[i].id) ? area.gates[i].solid.h + .3 : 0)
      })
    },
    dispose() {
      people.forEach(figure => figure.dispose())
      root.removeFromParent()
      const geometries = new Set<T.BufferGeometry>()
      root.traverse(node => {
        if (node instanceof T.Mesh && node.geometry !== cube) geometries.add(node.geometry)
      })
      geometries.forEach(geometry => geometry.dispose())
    },
  }
}
