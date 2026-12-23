import * as T from 'three'
import { palette, type SpatialAsset, type Glyph, type SpatialPart, type Triple } from './spatial'

// Outlines on a ten-unit em square. Even the thin marks have a closed
// back and real side walls. O is hollow through its entire extrusion.
const bar=[0,0,10,0,10,10,0,10]
const outlines:Record<string,number[][]>={
  '-':[bar], '|':[bar], '.':[[2,2,8,2,8,8,2,8]],
  ':':[[2,0,8,0,8,3,2,3],[2,7,8,7,8,10,2,10]],
  '#':[[1,0,3,0,3.3,2,5.3,2,5,0,7,0,7.3,2,10,2,10,4,7.6,4,7.9,6,10,6,10,8,8.2,8,8.5,10,6.5,10,6.2,8,4.2,8,4.5,10,2.5,10,2.2,8,0,8,0,6,1.9,6,1.6,4,0,4,0,2,1.3,2]],
  '=':[[0,0,10,0,10,3.4,0,3.4],[0,6.6,10,6.6,10,10,0,10]],
  '/':[[0,0,4,0,10,10,6,10]],
  '\\':[[6,0,10,0,4,10,0,10]],
  '[':[[0,0,10,0,10,2,3.4,2,3.4,8,10,8,10,10,0,10]],
  ']':[[0,0,10,0,10,10,0,10,0,8,6.6,8,6.6,2,0,2]],
  '+':[[0,3.4,3.4,3.4,3.4,0,6.6,0,6.6,3.4,10,3.4,10,6.6,6.6,6.6,6.6,10,3.4,10,3.4,6.6,0,6.6]],
  O:[[0,2.5,2.5,0,7.5,0,10,2.5,10,7.5,7.5,10,2.5,10,0,7.5]],
  I:[[0,0,10,0,10,1.9,7,1.9,7,8.1,10,8.1,10,10,0,10,0,8.1,3,8.1,3,1.9,0,1.9]],
  H:[[0,0,3,0,3,4,7,4,7,0,10,0,10,10,7,10,7,6,3,6,3,10,0,10]],
  M:[[0,0,2.6,0,2.6,6,5,2.8,7.4,6,7.4,0,10,0,10,10,7.4,10,5,6.5,2.6,10,0,10]],
  U:[[0,2,2,0,8,0,10,2,10,10,7,10,7,3,6,2,4,2,3,3,3,10,0,10]],
  V:[[3.7,0,6.3,0,10,10,7,10,5,3.8,3,10,0,10]],
  W:[[1.6,0,4,0,5,3.6,6,0,8.4,0,10,10,7.6,10,7,4,6,7.7,4,7.7,3,4,2.4,10,0,10]],
  X:[[0,0,3.3,0,5,3,6.7,0,10,0,6.6,5,10,10,6.7,10,5,7,3.3,10,0,10,3.4,5]],
  Y:[[3.5,0,6.5,0,6.5,4.4,10,10,6.5,10,5,7,3.5,10,0,10,3.5,4.4]],
}
export const alphabet=Object.keys(outlines)
const validTriple=(v:Triple)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export function validateAsset(a:SpatialAsset){
  const fail=(reason:string)=>{throw Error(a.id+' · '+reason)}
  if(!a.id||!/^[a-z][a-z0-9.-]*$/.test(a.id)||!a.label||!a.parts?.length)fail('Missing model identity or parts')
  const required=a.category==='helmet'?['neck','head']:a.category==='weapon'?['grip','head']:[]
  for(const key of [a.mount,...required])
    if(!key||!a.anchors||!Object.hasOwn(a.anchors,key))fail('Missing anchor '+key)
  for(const [key,value] of Object.entries(a.anchors))
    if(!key||!validTriple(value))fail('Invalid anchor '+key)
  const names=new Set<string>()
  for(const p of a.parts){
    if(!p.name||names.has(p.name)||!p.glyphs?.length||!validTriple(p.pivot))fail('Invalid part '+p.name)
    if(p.bind&&(p.bind.length!==16||!p.bind.every(Number.isFinite)))fail('Invalid socket matrix')
    names.add(p.name)
    for(const g of p.glyphs){
      if(typeof g.char!=='string'||!/^[!-~]$/.test(g.char)||!Object.hasOwn(outlines,g.char))fail('Unsupported glyph '+g.char)
      if(!Object.hasOwn(palette,g.role))fail('Unknown palette role')
      if(!validTriple(g.position)||!validTriple(g.rotation)||!validTriple(g.scale)||g.scale.some(n=>n<=0))
        fail('Invalid transform in '+p.name)
    }
  }
}

export function validateRegistry(assets:SpatialAsset[]){
  const ids=new Set<string>()
  for(const a of assets){
    validateAsset(a)
    if(ids.has(a.id))throw Error('Duplicate spatial model '+a.id)
    ids.add(a.id)
  }
}

function points(xy:number[]){
  const v:T.Vector2[]=[]
  for(let i=0;i<xy.length;i+=2)v.push(new T.Vector2(xy[i]*.1-.5,xy[i+1]*.1-.5))
  return v
}
export function letter(char:string){
  const shapes=outlines[char].map(outline=>new T.Shape(points(outline)))
  if(char==='O')shapes[0].holes.push(new T.Path(points([3,3.5,3,6.5,4,7.5,6,7.5,7,6.5,7,3.5,6,2.5,4,2.5])))
  if(char==='#')shapes[0].holes.push(new T.Path(points([3.6,4,3.9,6,5.9,6,5.6,4])))
  // One wall per edge. A bevel ring costs more than the whole face at game scale.
  const mesh=new T.ExtrudeGeometry(shapes,{depth:1,bevelEnabled:false,steps:1})
  mesh.translate(0,0,-.5)
  mesh.deleteAttribute('uv')
  const n=mesh.attributes.normal,tints=new Float32Array(n.count*3)
  for(let i=0;i<n.count;i++){
    const z=n.getZ(i)
    const shade=z>.99?1:z<-.02?.32:.58
    tints.fill(shade,3*i,3*i+3)
  }
  mesh.setAttribute('color',new T.BufferAttribute(tints,3))
  mesh.computeBoundingBox()
  return mesh
}

export type Placement={part:SpatialPart;glyph:Glyph;matrix:T.Matrix4}
export function placement(part:SpatialPart,glyph:Glyph):Placement{
  const [x,y,z]=glyph.rotation
  const r=Math.PI/180
  const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(x*r,y*r,z*r,'YXZ'))
    .scale(new T.Vector3(...glyph.scale))
    .setPosition(new T.Vector3(...part.pivot).add(new T.Vector3(...glyph.position)))
  if(part.bind)matrix.premultiply(new T.Matrix4().fromArray(part.bind))
  return {part,glyph,matrix}
}

// One batch per distinct character regardless of colour. Keep CPU indices
// for picking. Rebuild only on geometry edits, isolation or model changes.
export class SpatialPrint {
  readonly pivot=new T.Group()
  readonly model=new T.Group()
  readonly bounds=new T.Box3()
  readonly material=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.21})
  readonly batches=new Map<T.InstancedMesh,Placement[]>()
  private cache=new Map<string,T.BufferGeometry>()
  triangles=0
  count=0
  constructor(){this.pivot.add(this.model)}
  private clear(){
    for(const batch of this.batches.keys()){
      batch.removeFromParent()
      batch.dispose()
    }
    this.batches.clear()
    this.bounds.makeEmpty()
    this.count=this.triangles=0
  }
  build(a:SpatialAsset,only=''){
    validateAsset(a)
    this.clear()
    this.model.position.set(...a.anchors[a.mount]).negate()
    const groups=new Map<string,Placement[]>()
    for(const part of a.parts){
      if(only&&part.name!==only)continue
      for(const g of part.glyphs){
        if(!groups.has(g.char))groups.set(g.char,[])
        groups.get(g.char)!.push(placement(part,g))
      }
    }
    const box=new T.Box3()
    for(const [char,rows] of groups){
      if(!this.cache.has(char))this.cache.set(char,letter(char))
      const shape=this.cache.get(char)!
      const batch=new T.InstancedMesh(shape,this.material,rows.length)
      batch.name=char
      rows.forEach(({matrix},i)=>{
        batch.setMatrixAt(i,matrix)
        this.bounds.union(box.copy(shape.boundingBox!).applyMatrix4(matrix))
      })
      batch.computeBoundingBox()
      batch.computeBoundingSphere()
      this.count+=rows.length
      this.triangles+=rows.length*shape.attributes.position.count/3
      this.model.add(batch)
      this.batches.set(batch,rows)
    }
    this.tint()
  }
  tint(part='',selected?:Glyph){
    const color=new T.Color()
    for(const [batch,rows] of this.batches){
      rows.forEach(({glyph,part:p},i)=>{
        color.set(glyph===selected?0x55ffe8:palette[glyph.role])
        if(part&&p.name!==part&&glyph!==selected)color.multiplyScalar(.12)
        batch.setColorAt(i,color)
      })
      batch.instanceColor!.needsUpdate=true
    }
  }
  dispose(){
    this.clear()
    this.pivot.removeFromParent()
    this.material.dispose()
    for(const shape of this.cache.values())shape.dispose()
    this.cache.clear()
  }
}

// The turn and swing use the attachment as origin. No combat data is sampled.
export function previewPose(group:T.Group,a:SpatialAsset,phase:number){
  const t=phase*Math.PI*2
  if(a.category==='helmet')group.rotation.set(.18*Math.sin(2*t),.91*Math.sin(t),.08*Math.sin(t),'YXZ')
  else if(a.category!=='weapon')group.rotation.set(0,.94*Math.sin(t),0,'YXZ')
  else group.rotation.set(.17*Math.sin(t),.5*Math.sin(t),.94*Math.sin(t)-.135*(1-Math.cos(t)),'YXZ')
}
