import {SpatialBatch} from './spatialBatch'
import {models} from './spatialKit'
import {Foundry,Wear} from './foundry'
import {forms} from './forge'
import * as T from 'three'
import { plates,flip,pitch } from './plates'

export const silver=['#d5e9ec','#fff6d7','#7297a9','#48beb9']
export const rust=['#e4b492','#ffdf9e','#aa7760','#dc6443']
export const violet=['#d0bdd2','#ffe0a3','#91819c','#b35a86']
export const brass=['#ddb26d','#fff3bc','#ba8559','#f48a43']
export const salt=['#b2ccc3','#ffcf85','#689991','#7abd98']
export function team(s:Stamp){
  const kind=models.get(s.plate)?.category
  if(kind==='shield'||kind==='weapon')return 0
  const colors=s.colors
  return colors===silver?0:colors===rust?1:colors===salt?2:colors===violet?3:4
}
export function ink(c:string) {return 'Xx%w'.includes(c)?3:'#:.'.includes(c)?2:'O+*@^'.includes(c)?1:0}

export class Stamp extends T.Object3D {
  pulse?:T.Vector3
  wet=0
  wear=new Wear()
  intensity=1
  constructor(public plate:string,public colors=silver) {super()}
}
export function mount(parent:T.Object3D,id:string,anchor:string,child:T.Object3D,z=0) {
  const a=plates[id], [x,y]=a.anchors[anchor]
  child.position.set((x-a.pivot[0])*a.cell*pitch,(a.pivot[1]-y)*a.cell,z)
  parent.add(child)
}
const W=20,H=28,size=1024,capacity=2048
// One shelf atlas for both directions. Each instance is an articulated part.
export class Press {
  static previewWorld=false
  readonly solid=new Foundry()
  lighting={brightness:1,glow:0,time:0,reduced:false}
  private scene=new T.Scene()
  readonly spatial=new SpatialBatch(this.scene,this.solid.lightUniforms)
  private sheet=document.createElement('canvas')
  private atlas=new T.CanvasTexture(this.sheet)
  private uv=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  private rects=new Map<string,number[]>()
  private full=false
  private x=0
  private y=0
  private shelf=0
  private matrix=new T.Matrix4()
  private geometry=new T.PlaneGeometry()
  private material=new T.ShaderMaterial({
    uniforms:{sheet:{value:this.atlas},depth:{value:null},resolution:{value:new T.Vector2()},raw:{value:false}},
    vertexShader:`
      attribute vec4 region;
      varying vec2 tex;
      varying float gain;
      void main(){
        tex=region.xy+uv*region.zw;
        gain=instanceColor.r;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sheet,depth;
      uniform vec2 resolution;
      uniform bool raw;
      varying vec2 tex;
      varying float gain;
      void main(){
        if(!raw && gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/resolution).r+.0001) discard;
        // Preserve fine strokes below 540p without enlarging the rig.
        float small=1.-smoothstep(400.,620.,resolution.y);
        vec4 c=texture2D(sheet,tex,-.13-.14*small);
        if(c.a<.15) discard;
        gl_FragColor=vec4(c.rgb*gain*(1.14+.09*small),min(1.,c.a*(1.27+.08*small)));
      }`,
    side:T.DoubleSide,transparent:true,forceSinglePass:true
  })
  private batch=new T.InstancedMesh(this.geometry,this.material,capacity)
  private color=new T.Color()
  private point=new T.Vector3()
  constructor() {
    this.sheet.width=this.sheet.height=size
    this.atlas.minFilter=T.LinearMipmapLinearFilter
    this.geometry.setAttribute('region',this.uv)
    this.batch.frustumCulled=false
    this.batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.scene.add(this.solid.mesh,this.batch)
  }
  private rect(s:Stamp,left:boolean) {
    const a=plates[s.plate],key=a.id+s.colors[0]+left
    const cached=this.rects.get(key)
    if(cached)return cached
    const w=a.rows[0].length*W,h=a.rows.length*H
    if(this.x+w+8>size){this.x=0;this.y+=this.shelf;this.shelf=0}
    if(this.y+h+8>size){this.full=true;return undefined}
    const ctx=this.sheet.getContext('2d')!
    ctx.font='bold 29px Consolas, monospace'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.lineJoin='round'
    ctx.strokeStyle='#100e10'
    ctx.lineWidth=6
    for(const stroke of [true,false])a.rows.forEach((row,j)=>{
      const line=left?flip(row):row
      for(let i=0;i<line.length;i++){
        const c=line[i]
        if(c===' ')continue
        const x=this.x+4+W*(i+.5),y=this.y+4+H*(j+.5)
        if(stroke) ctx.strokeText(c,x,y)
        else {ctx.fillStyle=s.colors[ink(c)];ctx.fillText(c,x,y);ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.25;ctx.strokeText(c,x,y)}
      }
    })
    const rect=[(this.x+4+(left?w:0))/size,1-(this.y+4+h)/size,(left?-w:w)/size,h/size]
    this.rects.set(key,rect)
    this.x+=w+8
    this.shelf=Math.max(this.shelf,h+8)
    this.atlas.needsUpdate=true
    return rect
  }
  draw(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.OrthographicCamera,depth:T.Texture|null,resolution:T.Vector2) {
    if(import.meta.env.DEV&&depth&&Press.previewWorld)return
    let n=0
    // Repack from the visible set on overflow after long campaigns.
    for(let pass=0;pass<2;pass++){
      if(this.full){
        this.sheet.getContext('2d')!.clearRect(0,0,size,size)
        this.rects.clear()
        this.x=this.y=this.shelf=n=0
        this.full=false
      }
      this.spatial.begin()
      this.solid.begin(depth,resolution,scene,this.lighting)
      scene.traverseVisible(s=>{
        if(s instanceof T.PointLight)this.solid.lamp(s)
        if(!(s instanceof Stamp))return
        const m=s.matrixWorld,a=plates[s.plate]
        const w=a.rows[0].length*a.cell*pitch,h=a.rows.length*a.cell
        this.point.setFromMatrixPosition(m)
        if(Math.abs(this.point.x-camera.position.x)>camera.right+4 || Math.abs(this.point.y-camera.position.y)>camera.top+4)return
        if(models.has(s.plate)){
          this.spatial.add(s,team(s),this.lighting.reduced)
          return
        }
        if(n>=capacity)return
        if(forms[s.plate]){
          this.solid.add(s,m.determinant()<0,s.plate.startsWith('masonry-')?5:team(s))
          return
        }
        const r=this.rect(s,m.determinant()<0)
        if(!r)return
        this.uv.setXYZW(n,r[0],r[1],r[2],r[3])
        this.matrix.makeScale(w,h,1).setPosition(w/2-a.pivot[0]*a.cell*pitch,a.pivot[1]*a.cell-h/2,a.depth).premultiply(m)
        this.batch.setMatrixAt(n,this.matrix)
        this.batch.setColorAt(n++,this.color.setScalar(s.intensity))
      })
      if(!this.full)break
    }
    this.solid.finish()
    this.spatial.finish()
    if(!n&&!this.solid.mesh.visible&&!this.spatial.stats.calls)return
    this.batch.visible=n>0
    this.batch.count=n
    if(n)for(const attribute of [this.batch.instanceMatrix,this.batch.instanceColor!,this.uv]){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,n*attribute.itemSize)
      attribute.needsUpdate=true
    }
    const u=this.material.uniforms
    u.depth.value=depth;u.resolution.value=resolution;u.raw.value=!depth
    renderer.autoClear=false
    if(depth)renderer.clearDepth()
    renderer.render(this.scene,camera)
    renderer.autoClear=true
  }
  dispose(){this.spatial.dispose();this.solid.dispose();this.batch.dispose();this.geometry.dispose();this.material.dispose();this.atlas.dispose()}
}