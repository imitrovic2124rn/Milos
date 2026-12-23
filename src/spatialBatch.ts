import * as T from 'three'
import type { Surface } from './foundry'
import { palette } from './spatial'
import { models, livery, socketMatrix } from './spatialKit'
import { letter, placement } from './spatialMesh'

type Pool={mesh:T.InstancedMesh;triangles:number}
type Stroke={pool:Pool;local:T.Matrix4;tint:T.Color}

// Instance matrices include the entire socket chain, including the mirror
// when an actor turns. Extrusions are closed. DoubleSide keeps mirrored
// batches valid while ordinary depth writes occlude the far glyphs.
export class SpatialBatch {
  private pools=new Map<string,Pool>()
  private templates=new Map<string,Stroke[]>()
  private matrix=new T.Matrix4()
  private color=new T.Color()
  private material:T.ShaderMaterial
  readonly stats={glyphs:0,triangles:0,calls:0}
  constructor(private scene:T.Scene,uniforms:Record<string,T.IUniform>){
    this.material=new T.ShaderMaterial({
      uniforms,vertexColors:true,side:T.DoubleSide,
      vertexShader:`
        uniform vec4 lamps[6];
        uniform float brightness,ambient;
        varying vec3 ink;
        void main(){
          vec4 world=instanceMatrix*vec4(position,1.);
          mat3 b=mat3(instanceMatrix);
          vec3 n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
          float warm=ambient;
          for(int i=0;i<6;i++){
            vec3 d=lamps[i].xyz-world.xyz;
            warm+=lamps[i].w*max(0.,1.-length(d)/6.)*(.39+.61*max(0.,dot(n,normalize(d+vec3(0.,0.,2.)))));
          }
          float key=max(0.,dot(n,vec3(-.38,.65,.66)));
          float rim=max(0.,dot(n,vec3(.68,.57,-.43)));
          vec3 light=vec3(.54+.78*key+.57*rim)+vec3(.72,.35,.12)*min(warm,1.55);
          ink=color*instanceColor*light*clamp(.46+.54*brightness,.48,1.55);
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader:`
        uniform sampler2D worldDepth;
        uniform bool raw;
        uniform vec2 screenSize;
        varying vec3 ink;
        void main(){
          if(!raw&&gl_FragCoord.z>texture2D(worldDepth,gl_FragCoord.xy/screenSize).r+.00008)discard;
          gl_FragColor=vec4(ink,1.);
          #include <colorspace_fragment>
        }`
    })
  }
  private allocate(shape:T.BufferGeometry,n:number){
    const m=new T.InstancedMesh(shape,this.material,n)
    m.frustumCulled=false
    m.count=0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.setColorAt(0,this.color)
    m.instanceColor!.setUsage(T.DynamicDrawUsage)
    this.scene.add(m)
    return m
  }
  private grow(pool:Pool){
    const old=pool.mesh
    const m=this.allocate(old.geometry,old.count*2)
    m.name=old.name
    m.count=old.count
    m.instanceMatrix.array.set(old.instanceMatrix.array)
    m.instanceColor!.array.set(old.instanceColor!.array)
    old.removeFromParent()
    old.dispose()
    return pool.mesh=m
  }
  private compile(id:string,team:number){
    const socket=socketMatrix(id)
    const strokes:Stroke[]=[]
    for(const p of models.get(id)!.parts)for(const g of p.glyphs){
      let pool=this.pools.get(g.char)
      if(!pool){
        const shape=letter(g.char)
        pool={mesh:this.allocate(shape,128),triangles:shape.attributes.position.count/3}
        pool.mesh.name=g.char
        this.pools.set(g.char,pool)
      }
      const local=placement(p,g).matrix.premultiply(socket)
      strokes.push({pool,local,tint:new T.Color(palette[livery(g.role,team)])})
    }
    this.templates.set(id+team,strokes)
    return strokes
  }
  begin(){
    for(const {mesh} of this.pools.values())mesh.count=0
  }
  add(s:Surface,team:number,reduced:boolean){
    const strokes=this.templates.get(s.plate+team)??this.compile(s.plate,team)
    const {wear,pulse}=s
    const flash=reduced?0:wear.flash*Math.max(0,1-wear.age/.145)
    const strength=s.intensity*(1-.13*s.wet)
    for(const {pool,local,tint} of strokes){
      const mesh=pool.mesh.count===pool.mesh.instanceMatrix.count?this.grow(pool):pool.mesh
      const i=mesh.count++
      this.matrix.multiplyMatrices(s.matrixWorld,local)
      mesh.setMatrixAt(i,this.matrix)
      const e=this.matrix.elements
      let light=0
      if(pulse?.z&&!reduced)light=pulse.z*Math.max(0,1-4*((e[12]-pulse.x)**2+(e[13]-pulse.y)**2))
      let gain=strength
      if(wear.age<6){
        const v=local.elements
        const f=Math.max(0,1-22*((v[12]-wear.x)**2+(v[13]-wear.y)**2))
        gain*=1-.55*f*Math.min(1,(6-wear.age)*.4)
        light+=f*flash
      }
      this.color.copy(tint).multiplyScalar(gain)
      this.color.r+=light;this.color.g+=light*.61;this.color.b+=light*.29
      mesh.setColorAt(i,this.color)
    }
  }
  finish(){
    const s=this.stats
    s.glyphs=s.triangles=s.calls=0
    for(const {mesh,triangles} of this.pools.values()){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      s.glyphs+=mesh.count;s.triangles+=mesh.count*triangles;s.calls++
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,mesh.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
  dispose(){
    for(const {mesh} of this.pools.values()){
      mesh.removeFromParent()
      mesh.dispose()
      mesh.geometry.dispose()
    }
    this.pools.clear()
    this.templates.clear()
    this.material.dispose()
  }
}
