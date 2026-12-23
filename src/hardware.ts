import * as T from 'three'
import { relief } from './architecture'
import type { Fixture } from './campaign'
import type { TraversalChain } from './level'

// Use the district's material batches. None of the parts here has a collider.
// Profiles in architecture.ts use the same depth-tested atlas as deck edges.
type Build = (parent:T.Group, material:T.Material, x:number,y:number,z:number,
  w:number,h:number,d:number, shape?:T.BufferGeometry, angle?:number)=>void

const iron=new T.MeshLambertMaterial({color:0x51473b})
const bronze=new T.MeshLambertMaterial({color:0xb18148,emissive:0x502e0f})
export const isHardwareMetal=(material:T.Material)=>material===iron||material===bronze
const back=new T.MeshLambertMaterial({color:0x171412})
const link=new T.TorusGeometry(1,.242,6,12)
const lip=new T.TorusGeometry(1,.148,6,16)
const wheelIds=new Set(['relief','gateWheel','galleryWinch','bookWinch','bookReturn','publicCrank'])
const pullIds=new Set(['drain','bones'])

export function controlKind(f:Fixture){
  if(f.id==='safety')return 'pin'
  if(f.soundAt||pullIds.has(f.id))return 'pull'
  if(wheelIds.has(f.id))return 'wheel'
  if(f.puzzle==='archive'&&f.id!=='shutters')return 'seal'
  return 'lever'
}

// Engaged reversible switches can still be called from the other landing.
export function fittingLight(focus:number,engaged:boolean,reversible=false){
  const idle=engaged?(reversible?.66:.43):.89
  return idle+(focus===1?.32:focus>.4?.12:0)
}

export function controlModel(parent:T.Group, f:Fixture, build:Build){
  const kind=controlKind(f), moving=new T.Group()
  parent.add(moving)
  // This keeper shares the upper landing with the hoist lever, only .43
  // units away. Show the actual pin beside the handle on the same housing.
  if(kind==='pin'){
    build(parent,back,0,.47,-.08,.32,.94,.39)
    build(parent,iron,0,.47,.12,.27,.88,.18)
    relief(parent,'strap',0,.63,.23,.323,.13,.69)
    build(moving,bronze,0,-.238,0,.106,.49,.123)
    build(moving,bronze,0,0,0,.151,.152,.28,link)
    const ring=relief(moving,'studFace',0,0,.107,.346,.346)
    moving.position.set(0,1.176,.29)
    let initial=true
    return (dt:number,engaged:boolean,focus:number)=>{
      moving.position.y+=((engaged?.411:1.176)-moving.position.y)*(initial?1:1-Math.exp(-12*dt))
      initial=false
      ring.intensity=fittingLight(focus,engaged)
    }
  }
  const pull=kind==='pull', wheel=kind==='wheel', seal=kind==='seal'
  const y=pull?1.14:wheel?.96:seal?1.05:.695
  const width=pull?.47:wheel?1.04:.69
  // The dark foot and boxed receiver meet the floor. A bell rope hangs free.
  if(!pull){
    relief(parent,'shade',0,.025,.55,width+.36,.103,.81)
    build(parent,back,0,y*.47,-.22,width+.08,y*.94,.37)
    build(parent,iron,0,y*.49,-.07,width*.86,y*.98,.31)
    build(parent,iron,0,.097,.01,width+.14,.19,.48)
    relief(parent,'strap',0,.15,.262,width,.145,.71)
  }
  build(parent,back,0,y,pull?-.43:-.08,width+.15,pull?1.39:width+.11,.39)
  build(parent,iron,0,y,.01,width,pull?1.32:width,.25)
  moving.position.set(0,y,.285)
  const pins=relief(parent,'strap',0,y+(pull?.593:width*.38),.165,width,.143)
  const fittings:ReturnType<typeof relief>[]=[]
  let knob:ReturnType<typeof relief>
  if(pull){
    // A short pull ends in a transverse handgrip, never a ladder of rings.
    build(parent,bronze,0,y+.39,.175,.17,.46,.22)
    build(moving,bronze,0,.235,0,.105,.79,.137)
    fittings.push(relief(moving,'spindle',0,.189,.084,.122,.519))
    build(moving,bronze,0,-.172,0,.193,.18,.227,link)
    build(moving,iron,0,-.349,.048,.673,.164,.226)
    knob=relief(moving,'grip',0,-.349,.172,.636,.207)
  }else if(wheel){
    build(moving,back,0,0,-.089,.536,.536,.65,link)
    build(moving,bronze,0,0,.044,.493,.493,.69,lip)
    for(let i=0;i<3;i++)build(moving,bronze,0,0,0,.954,.074,.123,undefined,i*Math.PI/3)
    build(moving,bronze,.395,0,.116,.16,.176,.208)
    // Tangential cuts catch light along the rim without a halo around the wheel.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      fittings.push(relief(moving,'rim',Math.sin(a)*.495,Math.cos(a)*.495,.158,.24,.093,1,-a))
    }
    fittings.push(relief(moving,'studFace',.396,0,.238,.194,.194))
    knob=relief(moving,'hub',0,0,.13,.51,.51)
  }else if(seal){
    build(moving,bronze,0,0,0,.54,.54,.245)
    knob=relief(moving,f.id==='hand'?'hand':'lampSeal',0,0,.146,.54,.59)
  }else{
    build(moving,back,.048,.443,-.083,.207,.986,.16)
    build(moving,bronze,0,.431,.048,.132,.871,.163)
    fittings.push(relief(moving,'spindle',0,.47,.139,.126,.531))
    build(moving,iron,0,.852,.063,.463,.22,.24)
    knob=relief(moving,'grip',0,.852,.192,.488,.236)
  }
  const hub=wheel||seal||pull?undefined:relief(parent,'studFace',0,y,.492,.415,.415)
  const reversible=!!f.flag?.startsWith('~')
  let initial=true
  return (dt:number,engaged:boolean,focus:number)=>{
    const t=initial?1:1-Math.exp(-12*dt)
    initial=false
    if(pull)moving.position.y+=((engaged?y-.32:y)-moving.position.y)*t
    else if(seal)moving.position.z+=((engaged?.128:.285)-moving.position.z)*t
    else {
      const angle=wheel?(engaged?-1.18:.82):(engaged?-.79:.53)
      moving.rotation.z+=(angle-moving.rotation.z)*t
    }
    const intensity=fittingLight(focus,engaged,reversible)
    knob.intensity=intensity
    for(const cut of fittings)cut.intensity=intensity*.84
    if(hub)hub.intensity=intensity*.91
    pins.intensity=intensity*.73
  }
}

export function gateLock(gate:T.Group,z:number){
  relief(gate,'shade',0,1.24,z,.827,.951,.94)
  const bar=relief(gate,'strap',0,1.58,z+.057,.797,.143,.77)
  const plate=relief(gate,'lock',0,1.23,z+.073,.56,.667)
  return (open:boolean,near=false)=>{
    plate.intensity=open?.32:near?1.19:.86
    bar.intensity=plate.intensity*.81
  }
}

// A rigid top shackle carries a pendulum of alternating face and edge links.
// Clamp the displacement at the free end, independent of shaft height.
export function climbingChain(parent:T.Group, c:TraversalChain, build:Build){
  // The register bolts under the projecting bookcase cornice.
  const head=c.top+(c.id==='register'?.69:1.12)
  const length=head-c.bottom-.44
  const group=new T.Group()
  group.position.set(c.x,head,-.26)
  parent.add(group)
  build(parent,back,c.x,head,-.634,1.486,.441,.609)
  build(parent,iron,c.x,head,-.417,1.328,.336,.434)
  for(const side of [-1,1]){
    build(parent,bronze,c.x+.491*side,head,-.191,.158,.41,.23)
    build(parent,iron,c.x+.247*side,head+.183,-.574,.139,.877,.355,undefined,side*-.746)
  }
  const cap=relief(parent,'studFace',c.x,head,-.012,.506,.506)
  const bands:ReturnType<typeof relief>[]=[]
  const count=Math.max(2,Math.round(length/.351))
  const step=length/count
  for(let i=0;i<count;i++){
    const y=-(i+.53)*step
    const w=i%2?.183:.088
    build(group,back,.037,y-.023,-.151,w+.031,.261,.28,link)
    build(group,i%2?bronze:iron,0,y,0,w,.229,.307,link)
    if(!(i%2))bands.push(relief(group,'linkFace',0,y,.104,.162,.342))
  }
  const tail=relief(group,'strap',0,-length+.017,.107,.333,.135)
  let angle=0, velocity=0, last=false, grabbed=false
  return (time:number,dt:number,selected:boolean,held:boolean,reduced:boolean)=>{
    const reach=selected||held
    if(dt>0){
      if(held!==grabbed)velocity+=held?.67:-.61
      else if(reach!==last)velocity+=reach?.55:-.46
      grabbed=held
      last=reach
      const draft=held||reduced?0:.033*Math.sin(time*1.65+c.x)
      const step=Math.min(dt,.05)
      velocity+=(28*(draft-angle)-6*velocity)*step
      angle=T.MathUtils.clamp(angle+velocity*step,-.133,.133)
      group.rotation.z=angle/length
    }
    const light=reach?1.075:.79
    cap.intensity=light
    tail.intensity=light
    for(const band of bands)band.intensity=light
  }
}
