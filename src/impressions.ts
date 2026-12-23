import {Group,Vector3,type Scene} from 'three'
import {Stamp,brass,silver,salt,rust} from './press'
import {phase,stats,volume,type Attack} from './combat'
import {clearLine,type Body} from './collision'
import type {Stone} from './level'
import type {Rig} from './rig'

const shale=['#aba08d','#cfbfa1','#99877b','#9b8475']
const wood=['#c08c5c','#efc18a','#8c6648','#a7714d']
const skin=['#b67a67','#d99980','#925c50','#995543']
// Center plate, debris, lifetime in seconds, count, speed, gravity,
// relative size, depth, reduced-flash gain, origin and emission cone.
function motif(center:string,fragment:string,colors:string[],life:number,count:number,speed:number,
  gravity:number,size=1,origin:'contact'|'foot'|'wall'|'hand'|'tip'='contact',z=1.02,reduced=.76){
  return {center,fragment,colors,life,count,speed,gravity,size,origin,z,reduced}
}
export const motifs:Record<string,ReturnType<typeof motif>>={
  nick:motif('nick','bladeChip',silver,.124,3,4.8,10,.94),
  thrust:motif('spike','shiver',silver,.143,3,5.12,5,.93),
  mace:motif('drive','rivet',brass,.166,4,3.75,14),
  hammer:motif('maulBlow','chipsIron',brass,.256,5,4.8,18,1.12),
  charged:motif('sealBurst','shiver',silver,.196,6,5.2,13,1.12,'contact',1.16,.54),
  hit:motif('ironStar','shiver',silver,.19,5,4.8,11),
  stone:motif('dentDust','grit',shale,.34,5,3.1,17),
  wood:motif('snap','splitOak',wood,.32,5,3.8,15),
  flesh:motif('clothHit','chalk',skin,.15,2,2,6),
  block:motif('clang','shiver',brass,.17,3,3.3,8),
  parry:motif('cross','shiver',silver,.20,6,4.7,0,1.13,'contact',1.21,.59),
  break:motif('rift','rivet',brass,.29,4,3.7,14,1.11),
  shield:motif('snap','rim',brass,.37,4,3.65,17),
  helmet:motif('snap','faceplate',silver,.34,4,3.9,17),
  spear:motif('snap','haft',wood,.31,4,3.84,16),
  'ground-slam':motif('dentDust','grit',shale,.37,7,4,19,1.3),
  'load-hit':motif('dentDust','grit',shale,.4,6,4.1,20,1.26),
  slam:motif('dentDust','grit',shale,.31,5,3.65,18,1.15,'foot'),
  land:motif('dust','chalk',shale,.22,3,2.3,13,.84,'foot'),
  dash:motif('skid','chalk',shale,.18,3,2.95,12,.94,'foot'),
  stop:motif('chips','chalk',shale,.16,2,2.1,13,.76,'foot'),
  slide:motif('skid','chalk',shale,.22,2,1.92,11,.81,'foot'),
  kick:motif('kickDust','grit',shale,.21,3,2.6,13,.8,'wall'),
  'chain-launch':motif('tug','rivet',brass,.17,2,1.9,6,.82,'hand'),
  water:motif('ring','chalk',salt,.24,2,1.62,12,.89,'foot'),
  lever:motif('strain','',brass,.22,0,0,0),
  bell:motif('tug','',brass,.23,0,0,0),
  scrape:motif('spark','shiver',brass,.14,2,2.4,6),
  miss:motif('miss','',shale,.105,0,0,0,.88,'tip')
}
const paths={
  sword:['edgeCut',.078,.16],mace:['crushCut',.069,.18],
  spear:['pointCut',.065,.24],hammer:['maulCut',.078,.2]
} as const
class Particle {
  stamp=new Stamp('spark')
  life=0
  total=0
  dx=0
  dy=0
  gravity=0
  spin=0
  gain=1
}
class History {
  point=new Vector3()
  root=new Vector3()
  attack:Attack|null=null
  facing=0
  weapon=''
  index=0
  particles=Array.from({length:7},()=>new Particle())
}

export class Impressions {
  private group=new Group()
  private pool=Array.from({length:72},()=>new Particle())
  private histories=new Map<Rig,History>()
  private next=0
  private lastX=NaN
  private lastY=NaN
  track(b:Body){
    const jumped=(b.x-this.lastX)**2+(b.y-this.lastY)**2>6.25
    if(jumped)this.reset()
    this.lastX=b.x;this.lastY=b.y
    return jumped
  }
  private tip=new Vector3()
  constructor(scene:Scene){
    scene.add(this.group)
    for(const p of this.pool){this.group.add(p.stamp);p.stamp.visible=false}
  }
  reset(){
    for(const p of this.pool){p.life=0;p.stamp.visible=false}
    for(const h of this.histories.values())for(const p of h.particles)p.stamp.removeFromParent()
    this.histories.clear()
    this.next=0
    this.lastX=this.lastY=NaN
  }
  dispose(){this.reset();this.group.removeFromParent()}
  emit(event:string,x:number,y:number,direction:number,surface='armor',reduced=false,force=1){
    const material=surface==='stone'||surface==='wood'
    const key=event==='equipment'?surface==='wood'?'spear':surface==='shield'?'shield':'helmet':
      event==='hurt'?'hit':event==='hit'&&surface==='flesh'?'flesh':
      material&&(event==='break'||event==='hit')?surface:event
    const def=motifs[key]
    if(!def)return
    const board=def.origin==='foot'&&surface==='wood'
    const count=reduced?Math.floor(def.count*.55):def.count
    for(let i=0;i<=count;i++){
      const p=this.pool[this.next++%this.pool.length],s=p.stamp
      const sign=direction<0?-1:1
      const angle=key==='thrust'?(i-2)*.28:key==='parry'?i*Math.PI*2/count:
        (def.origin==='foot'||key==='ground-slam'||key==='load-hit')?.34+2.45*(i-.5)/Math.max(count,1):
        -.59+2.44*(i-.4)/Math.max(count,1)
      const v=i?def.speed*force*(.78+.11*(i%3)):0
      s.plate=i?board?'splitOak':def.fragment:def.center
      s.colors=board?wood:def.colors
      s.visible=true
      s.position.set(x,y,def.z+.004*i)
      s.rotation.z=i?sign*angle:0
      const size=def.size*(i?.82:1)*Math.min(1.23,force)
      s.scale.set(sign*size,size,1)
      p.dx=Math.cos(angle)*v*sign
      p.dy=i?Math.sin(angle)*v:key==='water'?0:.35
      p.spin=i&&def.gravity>10?(i%2?6:-5):0
      p.gravity=i?def.gravity:0
      p.life=p.total=def.life*(i?.81+.06*(i%4):.77)
      s.intensity=p.gain=reduced?def.reduced:1
    }
  }
  private tick(p:Particle,dt:number){
    if(p.life<=0)return
    p.life=Math.max(0,p.life-dt)
    p.stamp.visible=p.life>0
    p.stamp.position.x+=dt*p.dx
    p.stamp.position.y+=dt*(p.dy-.5*dt*p.gravity)
    p.dy-=dt*p.gravity
    p.stamp.rotation.z+=dt*p.spin
    p.stamp.intensity=p.gain*Math.min(1,p.life/p.total*2.4)
  }
  update(dt:number,enabled:boolean){
    this.group.visible=enabled
    if(!enabled){if(this.next||this.histories.size)this.reset();return}
    for(const p of this.pool)this.tick(p,dt)
    for(const [rig,h] of this.histories){
      if(!rig.root.parent||!rig.root.visible){
        for(const p of h.particles)p.stamp.removeFromParent()
        this.histories.delete(rig)
      }else for(const p of h.particles)this.tick(p,dt)
    }
  }
  trace(rig:Rig,a:Attack|null,b:Body,facing:number,reduced:boolean,solids:readonly Stone[]=[]){
    let h=this.histories.get(rig)
    const family=rig.trailFamily()
    if(!a||!family||a.kind==='fall'&&!a.landed||a.kind==='bolt'||a.kind==='censer'||a.kind==='rush'){
      if(h){this.clear(h);h.attack=null}
      return
    }
    if(!h){
      h=new History()
      this.histories.set(rig,h)
      for(const p of h.particles){this.group.add(p.stamp);p.stamp.visible=false}
    }
    const tip=rig.weaponPoint(this.tip)
    const weapon=rig.heldPlate()
    if(h.attack!==a||h.weapon!==weapon||h.facing!==facing||h.root.distanceToSquared(rig.root.position)>2.25){
      this.clear(h)
    }else if(phase(a)==='active'){
      const dx=tip.x-h.point.x,dy=tip.y-h.point.y
      const distance=Math.hypot(dx,dy)
      const [id,life,spacing]=paths[family]
      const n=distance<.025?0:Math.min(reduced?2:4,Math.ceil(distance/spacing))
      const extent=volume(a.kind,b,facing,a.weapon,a.wave??(a.technique?stats(a).reach:undefined))
      if(a.technique==='sword'){extent.low=b.y+.71;extent.high=b.y+1.39}
      for(let i=0;i<n;i++){
        const u=1-(n-i-.5)/n*Math.min(1,.63/distance)
        const x=h.point.x+dx*u,y=h.point.y+dy*u
        if(x<extent.left||x>extent.right||y<extent.low||y>extent.high||
          !clearLine(b.x,b.y+.85,x,y,solids))continue
        const p=h.particles[h.index++%h.particles.length]
        p.life=p.total=life
        const s=p.stamp
        s.visible=true;s.plate=id;s.colors=family==='hammer'||family==='mace'?brass:silver
        s.position.set(x,y,.23)
        s.rotation.z=Math.atan2(dy,dx)
        s.intensity=p.gain=(reduced?.44:.79)*(.55+.45*u)
      }
    }
    h.attack=a;h.weapon=weapon;h.facing=facing
    h.point.copy(tip);h.root.copy(rig.root.position)
  }
  private clear(h:History){
    for(const p of h.particles){p.life=0;p.stamp.visible=false}
  }
}