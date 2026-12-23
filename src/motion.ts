import {clamp} from './collision'
import {stats,overheadMove,type Attack} from './combat'
import type {KnightType} from './rig'

export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function ease(x:number){
  const t=clamp(x,0,1)
  return t*t*(3-2*t)
}

// All angles are radians. Arc is the absolute weapon angle from vertical.
// Key columns: hip advance, compression, torso, upper arm, elbow, arc.
type Key=readonly [number,number,number,number,number,number]
type Stroke=readonly [Key,Key,Key,Key]
const swings:Record<string,Stroke>={
  crush:[
    [-.055,.12,-.22,.92,1.32,-.28],
    [-.155,.105,.245,2.88,.91,.95],
    [.16,.17,-.52,1.82,.28,-1.45],
    [.2,.28,-.68,1.25,.33,-2.32]],
  maul:[
    [-.1,.14,-.17,.52,1.25,-.23],
    [-.18,.17,.36,2.86,1.14,.78],
    [.18,.23,-.54,1.81,.5,-1.64],
    [.17,.32,-.57,1.51,.35,-1.855]],
  floor:[
    [-.1,.15,-.19,.51,1.24,-.22],
    [-.18,.17,.36,2.86,1.14,.78],
    [.16,.24,-.58,1.48,.39,-1.95],
    [.18,.31,-.62,1.53,.36,-1.815]],
  cut:[
    [-.025,.03,.04,.63,1.23,-.41],
    [-.06,.04,.12,1.45,1.35,.25],
    [.13,.08,-.31,1.76,.36,-1.22],
    [.15,.15,-.39,1.22,.27,-2.46]],
  return:[
    [-.02,.11,-.29,.56,.7,-2.47],
    [-.07,.17,-.11,.3,.75,-2.71],
    [.1,.1,-.27,1.32,.58,-1.83],
    [.11,0,-.18,1.86,.84,-.39]],
  point:[
    [-.03,.08,-.04,.21,1.09,-1.41],
    [-.14,.17,.08,-.77,1.66,-1.58],
    [.15,.23,-.38,1.4,.2,-1.57],
    [.21,.245,-.42,1.48,.11,-1.58]],
  counter:[
    [-.07,.1,.13,.29,1.37,-.66],
    [-.15,.155,.19,.21,1.61,-1.02],
    [.14,.12,-.4,1.58,.41,-1.46],
    [.18,.15,-.51,1.42,.18,-1.88]],
  plunge:[
    [0,.01,-.09,.23,.56,-1.9],
    [.02,.03,-.22,.53,.65,-2.74],
    [.09,.21,-.51,.94,.55,-2.68],
    [.11,.25,-.55,.81,.6,-2.59]],
  bow:[
    [-.04,.06,-.09,.47,.69,-.14],
    [-.04,.14,.06,1.23,.1,0],
    [-.04,.14,.05,1.22,.12,0],
    [-.09,.085,.21,.95,.36,.21]],
  rush:[
    [-.08,.14,.14,-.32,.8,-.3],
    [-.13,.22,.19,-.56,.94,-.41],
    [.12,.24,-.48,-.21,.79,-.76],
    [.15,.2,-.54,-.25,.98,-.84]]
}
export function stroke(a:Attack,who:KnightType,weapon:string){
  const m=stats(a), t=a.time
  const held=a.kind==='heavy'&&!a.released&&a.charge>0
  const wind=clamp(t/m.wind,0,1)
  const release=clamp((t-m.wind)/m.active,0,1)
  const recovery=clamp((t-m.wind-m.active)/m.recover,0,1)
  const heavy=overheadMove(a.kind)
  const thrust=weapon.startsWith('spear')||weapon==='split'||weapon.startsWith('sword')&&(heavy||a.technique==='sword')||
    a.kind==='thrust'||a.kind==='airThrust'||a.kind==='hook'
  const kind=a.kind==='bolt'?'bow':a.kind==='rush'?'rush':a.kind==='fall'?'plunge':a.kind==='slam'?'floor':
    a.kind==='counter'?'counter':thrust?'point':weapon.startsWith('hammer')||weapon==='headsman'?'maul':
    heavy?'crush':a.kind==='follow'?'return':'cut'
  const [prep,load,impact,finish]=swings[kind]
  const active=t>=m.wind
  const cock=ease((wind-.19)/.56)
  // Held attacks park just before the live window. A charged release can
  // advance directly to wind, so the contact key must already read there.
  const drive=held||a.kind==='fall'&&!a.landed?0:ease((wind-.83)/.17)
  const through=ease(release/(heavy?.68:.73))
  const weight=ease(wind/.2)*(1-ease((recovery-.09)/.91))
  const sample=(i:number)=>mix(mix(mix(prep[i],load[i],cock),impact[i],drive),finish[i],through)
  const tension=held?ease(a.charge/.54):0
  const sweep=a.kind==='sweep'
  const aim=a.kind==='airThrust'?.57:a.kind==='thrust'?-.084:a.aim??0
  // A long blade finishes flatter so the point clears the floor.
  const arc=weapon.startsWith('sword')&&(kind==='cut'||kind==='return')?Math.max(-1.86,sample(5)):sample(5)
  const withdraw=thrust?Math.sin(Math.PI*recovery):0
  return {
    weight,wind,release,recovery,active,kind,
    x:sample(0)-.055*tension-.12*withdraw,
    dip:sample(1)+.06*tension+(sweep?.22:0),
    lean:sample(2)+.085*tension+(who==='armiger'&&!active?-.05:0),
    arm:sample(3)+aim-.47*withdraw-(sweep?.33:0),
    elbow:sample(4)+.45*withdraw,
    arc:arc+aim+(kind==='point'?0:.12*tension)-(sweep?.17:0),
  }
}

// Two rigid links measured down from their pivots. The bend sign chooses
// the anatomical side of the joint. Targets outside reach stop at extension.
export function joint(x:number,y:number,upper:number,lower:number,bend:number){
  const d=clamp(Math.hypot(x,y),Math.abs(upper-lower)+.00001,upper+lower-.00001)
  const flex=bend*Math.acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))
  return {angle:Math.atan2(x,-y)-Math.atan2(lower*Math.sin(flex),upper+lower*Math.cos(flex)),flex}
}

export class Motion {
  phase=0
  strideLength=2.32
  speed=0
  turn=0
  impulse=0
  cape=0
  hem=0
  contact=0
  block=0
  opened=0
  caught:Attack|null=null
  private facing=0
  private vx=0
  private previousX?:number
  reset(){
    this.caught=null
    this.phase=this.speed=this.turn=this.impulse=this.cape=this.hem=this.contact=this.block=this.opened=this.facing=this.vx=0
    this.strideLength=2.32
    this.previousX=undefined
  }
  advance(dt:number,x:number,vx:number,facing:number,ground:boolean,land:number,dash:number){
    if(dt<=0)return
    const dx=this.previousX===undefined?0:x-this.previousX
    this.previousX=x
    if(Math.abs(dx)>1.5)this.reset()
    if(this.facing&&this.facing!==facing)this.turn=1
    this.facing=facing
    const smooth=(rate:number)=>1-Math.exp(-dt*rate)
    this.turn*=Math.exp(-dt*14)
    this.contact*=Math.exp(-dt*13)
    this.block*=Math.exp(-dt*14)
    this.opened*=Math.exp(-dt*5)
    this.impulse=clamp((this.impulse+(vx-this.vx)*.036)*Math.exp(-dt*10),-.28,.28)
    this.vx=vx
    // Short steps in guard, longer strides at a run. The same distance
    // drives the support foot in Rig, independent of the attack clock.
    const pace=clamp((Math.abs(vx)-2)/3,0,1)
    this.strideLength=1.48+.84*pace+.38*clamp((Math.abs(vx)-5)/4.6,0,1)
    if(ground&&!dash)this.phase=(this.phase+clamp(dx,-.8,.8)*facing/this.strideLength+1)%1
    this.speed=mix(this.speed,ground&&!dash?clamp(Math.abs(vx)/.6,0,1):0,smooth(vx?36:30))
    const target=clamp(-Math.abs(vx)*.036-Math.abs(this.impulse)*.86-land*.65,-.61,.11)
    this.cape=mix(this.cape,target,smooth(14))
    this.hem=mix(this.hem,this.cape,smooth(6))
  }
}