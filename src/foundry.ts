import * as T from 'three'
import {forms,patterns,substances,type Region} from './forge'
import {flip,plates,pitch} from './plates'

export interface Surface extends T.Object3D {
  plate:string;colors:string[];pulse?:T.Vector3;intensity:number;wear:Wear;wet:number
}
export class Wear {
  x=0;y=0;age=10;flash=0
  mark(x:number,y:number,strength:number){
    this.x=x;this.y=y;this.age=0;this.flash=strength
  }
  tick(dt:number){this.age=Math.min(10,this.age+dt)}
  reset(){this.age=10;this.flash=0}
}
export interface Lighting {brightness:number; glow:number; time:number; reduced:boolean}
const unit=18
// Single-channel mask. Mirrored drawings reverse directional cells, never letters.
function sheet(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='black';ctx.fillRect(0,0,2048,2048)
  ctx.fillStyle='white';ctx.strokeStyle='white';ctx.lineWidth=.55
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 23px Consolas,monospace'
  const rects:Record<string,number[]>={'':[0,0,0,0]}
  let x=4,y=4,h=0
  // Pack by row count so short edge strips never reserve a tall shelf.
  const ordered=Object.values(patterns).sort((a,b)=>b.rows.length-a.rows.length)
  for(const p of ordered)for(const left of [false,true]){
    if(left&&p.id.startsWith('masonry-'))continue
    const w=p.cols*unit,t=p.rows.length*24
    if(x+w+6>2048){x=4;y+=h+8;h=0}
    if(y+t>2044)throw Error('Pattern atlas capacity')
    h=Math.max(h,t)
    p.rows.forEach((row,j)=>{
      const line=left?flip(row):row
      const margin=(p.cols-line.length)/2
      for(let i=0;i<line.length;i++){
        if(line[i]===' ')continue
        const a=x+(margin+i+.5)*unit,b=y+(j+.5)*24
        ctx.fillText(line[i],a,b,unit*p.scale);ctx.strokeText(line[i],a,b,unit*p.scale)
      }
    })
    rects[p.id+(left?'-':'')]=[(x+(left?w:0))/2048,1-(y+t)/2048,(left?-w:w)/2048,t/2048]
    x+=w+8
  }
  const map=new T.CanvasTexture(canvas)
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  return {map,rects}
}

// Precompute closed shells. The bevel follows each edge, the face rises
// to a ridge and the back cap closes against the next piece of armor.
function shell(id:string,r:Region){
  const a=plates[id],w=a.rows[0].length*a.cell*pitch,h=a.rows.length*a.cell
  const corners=r.outline.length/2
  const xy=r.outline.map((v,i)=>i%2?(a.pivot[1]*a.cell-v*h*.01):(v*w*.01-a.pivot[0]*a.cell*pitch))
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
  for(let i=0;i<xy.length;i+=2){
    minX=Math.min(minX,xy[i]);minY=Math.min(minY,xy[i+1])
    maxX=Math.max(maxX,xy[i]);maxY=Math.max(maxY,xy[i+1])
  }
  const width=maxX-minX,height=maxY-minY,cx=minX+width*.5,cy=minY+height*.5
  const vertices:number[][]=[],indices:number[]=[]
  const z=a.depth+r.depth
  const drop=.025
  const vertex=(x:number,y:number,d:number,nx:number,ny:number,nz:number)=>
    vertices.push([x,y,d,nx,ny,nz,(x-minX)/width,(y-minY)/height])
  vertex(cx,cy,z-drop,0,0,-1)
  for(let k=0;k<3;k++){
    for(let i=0;i<corners;i++){
      const j=i*2,p=(i+corners-1)%corners*2,q=(i+1)%corners*2
      const dx=xy[j]-cx,dy=xy[j+1]-cy,s=k===2?1-r.bevel:k===0?.93:1
      const ex=xy[q]-xy[p],ey=xy[q+1]-xy[p],len=Math.hypot(ex,ey)||1
      const nx=-ey/len,ny=ex/len
      const face=k===2
      vertex(cx+dx*s,cy+dy*s,z+(face?r.rise*.76:k===0?-drop:0),
        face?.82*dx/width:nx,face?.72*dy/height:ny,face?.92:k===1?.25:-.3)
      const b=1+k*corners+i,c=1+k*corners+(i+1)%corners
      if(!k)indices.push(0,b,c)
      else indices.push(b-corners,b,c,c,c-corners,b-corners)
      if(face)indices.push(1+corners*3,c,b)
    }
  }
  vertex(cx,cy,z+r.rise,0,0,1)
  return {vertices,indices,material:substances.indexOf(r.material),name:r.pattern}
}
export function compile(id:string){return forms[id].map(r=>shell(id,r))}
const templates=new Map<string,ReturnType<typeof compile>>()
const stride=23,limit=48000
export class Foundry {
  private data=new T.InterleavedBuffer(new Float32Array(limit*stride),stride).setUsage(T.DynamicDrawUsage)
  private index=new T.Uint16BufferAttribute(new Uint16Array(limit*6),1).setUsage(T.DynamicDrawUsage)
  private geometry=new T.BufferGeometry()
  private atlas=sheet()
  private material=new T.ShaderMaterial({
    uniforms:{
      inkMap:{value:this.atlas.map},worldDepth:{value:null},screenSize:{value:new T.Vector2()},
      raw:{value:true},brightness:{value:1},glow:{value:0},clock:{value:0},mode:{value:0},
      lamps:{value:Array.from({length:6},()=>new T.Vector4())},
      fog:{value:new T.Vector4(.145,.149,.125,0)},ambient:{value:0}
    },
    side:T.DoubleSide,
    vertexShader:`
      attribute vec4 mark,engraving;
      attribute vec3 finish;
      attribute vec2 local;
      attribute float tint;
      attribute vec3 contact;
      varying vec3 pos,N,surface;
      varying vec4 uvMask,damage;
      varying float team;
      varying vec3 pulse;
      varying vec2 part;
      void main(){
        pulse=contact;pos=position;N=normal;surface=finish;uvMask=engraving;damage=mark;team=tint;part=local;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D inkMap,worldDepth;
      uniform bool raw;
      uniform float brightness,clock,glow,mode,ambient;
      uniform vec4 lamps[6],fog;
      uniform vec2 screenSize;
      varying vec3 pos,N,surface;
      varying vec4 uvMask,damage;
      varying float team;
      varying vec3 pulse;
      varying vec2 part;
      void main(){
        if(!raw&&gl_FragCoord.z>texture2D(worldDepth,gl_FragCoord.xy/screenSize).r+.00008)discard;
        float mat=floor(surface.x+.5);
        if(mat==0.&&team>.5&&team<3.5)mat=1.;
        float wet=surface.y;
        vec3 metal=vec3(.34,.43,.51),print=vec3(.84,.95,1.);
        float polish=.84;
        vec3 accent=team<.5?vec3(.25,.76,.77):team<1.5?vec3(.93,.37,.19):
          team<2.5?vec3(.49,.78,.62):team<3.5?vec3(.78,.56,.84):vec3(.99,.69,.32);
        if(mat==1.){metal=vec3(.36,.29,.25);print=vec3(.98,.81,.65);polish=.51;}
        if(mat==2.){metal=vec3(.54,.33,.12);print=vec3(1.,.85,.51);polish=.7;}
        if(mat==3.){metal=accent*.49;print=accent;polish=.05;}
        if(mat==4.){metal=vec3(.37,.22,.12);print=vec3(.88,.68,.43);polish=.08;}
        if(mat==5.){metal=vec3(.25,.152,.105);print=vec3(.81,.6,.43);polish=.11;}
        if(mat==6.){metal=vec3(.047,.036,.047);print=vec3(.33,.22,.14);polish=0.;}
        if(mat==7.){metal=vec3(.74,.45,.28);print=vec3(.16,.084,.07);polish=.06;}
        if(mat==8.){metal=vec3(.69,.61,.44);print=vec3(.98,.85,.6);polish=.04;}
        if(mat==9.){metal=accent*.65;print=vec3(1.,.8,.46);polish=.21;}
        if(mat==10.){metal=vec3(.64,.76,.81);polish=1.;}
        if(team>4.5) {
          if(mat==0.){metal=vec3(.39,.35,.31);print=vec3(.88,.78,.64);polish=.13;}
          if(mat==3.){metal=vec3(.21,.26,.18);print=vec3(.64,.68,.38);}
        }
        vec3 n=normalize(N);
        float light=max(0.,dot(n,normalize(vec3(-.52,.85,.49))));
        float rim=1.-smoothstep(.23,.83,n.z);
        float glint=pow(max(0.,dot(n,normalize(vec3(-.28,.52,1.)))),12.+wet*21.);
        float recess=step(4.5,team)*smoothstep(2.1,7.6,-pos.z);
        polish*=1.-recess;
        rim*=1.-.83*recess;
        float warm=ambient;
        for(int i=0;i<6;i++){
          vec3 dir=lamps[i].xyz-pos;
          warm+=lamps[i].w*max(.0,1.-length(dir)*.1667)*(.39+.61*max(.0,dot(n,normalize(dir+vec3(0.,0.,2.)))));
        }
        warm=min(warm,.93);
        float stamp=texture2D(inkMap,uvMask.xy,-.17).r;
        float glyph=smoothstep(.075,.69,stamp);
        float strength=surface.z;
        float runoff=wet*polish*pow(max(0.,sin(uvMask.z*29.+1.6)),36.)*
          pow(max(0.,sin(uvMask.w*4.+clock*3.)),16.);
        vec3 base=metal*(.16+.58*light+.15*max(0.,n.z))*(1.-wet*.125);
        base+=polish*vec3(.74,.85,1.)*(glint*(.058+.15*wet)+runoff*.14);
        base+=rim*(metal*.38+vec3(.29,.34,.38)*polish)*(.39+light*1.28);
        base+=warm*vec3(.35,.17,.065)*(.32+polish)*(.27+light+rim);
        vec3 lettering=print*(.79+light*.25+wet*.14*glint)+vec3(.16,.076,.012)*warm;
        vec2 d=part-damage.xy;
        float cut=abs(d.y-.63*d.x+.014*sin(d.x*34.));
        float scar=(1.-smoothstep(.008,.025,cut))*(1.-smoothstep(.07,.19,length(d)))*damage.z;
        // Keep the bevel and the narrow blade edge. Wetness and warm
        // highlights have less influence on the face between the strokes.
        float masonry=step(4.5,team);
        if (mat!=7. && mat!=6.) base *= mix(.71,.87,masonry) + rim*.19;
        if (mat==10.) base *= 1.16;
        float inkGain=mix(1.01,1.08,masonry);
        vec3 c=mix(base,lettering*inkGain,glyph);
        c+=max(0.,strength-1.)*(glyph+.32*rim)*vec3(.54,.42,.23)*(1.+glow*.14);
        c=mix(c,vec3(.085,.058,.046),scar);
        c+=vec3(.85,.63,.37)*damage.w*exp(-11.*dot(d,d))*(glyph+.23+rim*.24)*(.69+.09*glow);
        vec2 distanceFromHit=pos.xy-pulse.xy;
        c+=vec3(.95,.68,.33)*pulse.z*exp(-7.*dot(distanceFromHit,distanceFromHit))*(glyph+.24*rim);
        c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),recess*.41)*(1.-recess*.16);
        c*=strength*clamp(.69+.29*brightness,.75,1.25);
        float haze=1.-exp(-pow(fog.w*(cameraPosition.z-pos.z),2.));
        c=mix(c,fog.rgb,haze*.48);
        if(mode==1.)c=metal*1.55;
        if(mode==2.)c=mix(vec3(.065),print,glyph);
        if(mode==3.)c=vec3(uvMask.zw,.3+.67*glyph);
        gl_FragColor=vec4(c,1.);
      }`
  })
  readonly mesh=new T.Mesh(this.geometry,this.material)
  private count=0
  private indices=0
  private lights=0
  // Both passes consume the same scene depth and local light samples.
  get lightUniforms(){
    const {worldDepth,raw,screenSize,brightness,lamps,ambient}=this.material.uniforms
    return {worldDepth,raw,screenSize,brightness,lamps,ambient}
  }
  get stats(){return {vertices:this.count,triangles:this.indices/3,capacity:limit}}
  private reduced=false
  inspect=0
  ambient=0
  constructor(){
    for(const [name,n,offset] of [['position',3,0],['normal',3,3],['engraving',4,6],['finish',3,10],['mark',4,13],['local',2,17],['tint',1,19],['contact',3,20]] as const)
      this.geometry.setAttribute(name,new T.InterleavedBufferAttribute(this.data,n,offset))
    this.geometry.setIndex(this.index)
    this.mesh.frustumCulled=false
  }
  begin(depth:T.Texture|null,res:T.Vector2,scene:T.Scene,lighting:Lighting){
    this.count=this.indices=this.lights=0
    const u=this.material.uniforms
    u.worldDepth.value=depth;u.raw.value=!depth;u.screenSize.value.copy(res)
    u.brightness.value=lighting.brightness;u.glow.value=lighting.glow;u.clock.value=lighting.time
    this.reduced=lighting.reduced
    u.mode.value=this.inspect;u.ambient.value=this.ambient
    for(const l of u.lamps.value)l.set(0,0,0,0)
    const fog=scene.fog
    u.fog.value.w=fog instanceof T.FogExp2?fog.density:0
  }
  lamp(light:T.PointLight){
    if(this.lights>=6||light.intensity<=0)return
    const e=light.matrixWorld.elements
    this.material.uniforms.lamps.value[this.lights++].set(e[12],e[13],e[14],Math.min(1,light.intensity*.105))
  }
  add(s:Surface,left:boolean,team:number){
    const id=s.plate
    let list=templates.get(id)
    if(!list){list=compile(id);templates.set(id,list)}
    const a=this.data.array,e=s.matrixWorld.elements
    // Normalise the axes of elongated architectural panels so a long
    // course of masonry has the same bevel lighting as a short one.
    const sx=team===5?1/Math.hypot(e[0],e[1]):1,sy=team===5?1/Math.hypot(e[4],e[5]):1
    const pulse=s.pulse
    const mark=s.wear,fade=Math.min(1,Math.max(0,(6-mark.age)*.4))
    const flash=this.reduced?0:mark.flash*Math.max(0,1-mark.age/.145)
    for(const r of list){
      if(this.count+r.vertices.length>limit)break
      const base=this.count
      const motif=r.name==='fold'?['fold','iron','salt','pale','lamp'][team]:r.name
      const rect=this.atlas.rects[motif+(left&&motif&&team!==5?'-':'')]
      for(const v of r.vertices){
        const i=this.count++*stride,x=v[0],y=v[1]
        a[i]=e[0]*x+e[4]*y+e[12];a[i+1]=e[1]*x+e[5]*y+e[13];a[i+2]=e[10]*v[2]+e[14]
        a[i+3]=e[0]*v[3]*sx+e[4]*v[4]*sy;a[i+4]=e[1]*v[3]*sx+e[5]*v[4]*sy;a[i+5]=e[10]*v[5]
        a[i+6]=rect[0]+v[6]*rect[2];a[i+7]=rect[1]+v[7]*rect[3]
        a[i+8]=v[6];a[i+9]=v[7];a[i+10]=r.material;a[i+11]=s.wet;a[i+12]=s.intensity
        a[i+13]=mark.x;a[i+14]=mark.y;a[i+15]=fade;a[i+16]=flash
        a[i+17]=x;a[i+18]=y;a[i+19]=team
        a[i+20]=pulse?.x??0;a[i+21]=pulse?.y??0;a[i+22]=this.reduced?0:pulse?.z??0
      }
      for(const j of r.indices)this.index.array[this.indices++]=base+j
    }
  }
  finish(){
    this.mesh.visible=this.count>0
    this.geometry.setDrawRange(0,this.indices)
    for(const buffer of [this.index,this.data]){
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,buffer===this.index?this.indices:this.count*stride)
      buffer.needsUpdate=true
    }
  }
  dispose(){this.geometry.dispose();this.material.dispose();this.atlas.map.dispose()}
}
