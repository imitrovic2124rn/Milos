import {Motion,ease,joint,mix,stroke} from './motion'
import { weapons, type Weapon, type Shield } from './kit'
import type { Boss } from './bosses'
import * as T from 'three'
import { clamp } from './collision'
import { vulnerableWind, guardable, stats, parryable, type Attack } from './combat'
import type { Archetype, Faction } from './campaign'
import type { Condition } from './equipment'

import { Stamp,mount,silver,salt,rust,violet,brass } from './press'
import { plates,identity } from './plates'
export type KnightType = 'player' | Archetype
export interface Pose {
  duty?:import('./campaign').Duty
  equipped?:string|null
  guardId?:string|null
  wield?: Weapon
  carried?: Shield
  binding?: number
  second?: boolean
  time: number
  velocity: number
  upward: number
  grounded: boolean
  landing: number
  dodge: number
  hurt: boolean
  death: number
  action: Attack | null
  ready: boolean
  guarding?: boolean
  parry?: boolean
  parryAccent?: number
  ledgeX?:number
  ledgeY?:number
  mantle?: boolean
  reducedFlashes?: boolean
  injured?: boolean
  recoil?: number
  attention?: number
  dt?: number
  rain?:number
  shield?: Condition
  spear?: Condition
  helmet?: Condition
  yielding?: boolean
  speaking?: number
  traversal?: 'free' | 'mantle' | 'vault' | 'slide' | 'crouch' | 'kick' | 'chain'
  zip?: boolean
  climb?: number
  chainAim?: number
  groundTell?: number
}

export class Rig {
  root = new T.Group()
  private torso = new T.Group()
  private frontArm = new T.Group()
  private forearm = new T.Group()
  private rearArm = new T.Group()
  private weapon = new T.Group()
  private legs = [new T.Group(), new T.Group()]
  private shins = [new T.Group(), new T.Group()]
  private cloak = new T.Group()
  private helmet = new T.Group()

  readonly motion=new Motion()
  private feetShade=new Stamp('footing')
  private parts:Stamp[]=[]
  private wetness=0
  private impactPoint=new T.Vector3()
  private pulse=new T.Vector3()
  private source?:Stamp
  private inverse=new T.Quaternion()
  private pelvis=new T.Group()
  private skirt:Stamp
  private feet=[new T.Group(),new T.Group()]
  private tails:Stamp
  private rearHand:Stamp
  private head:Stamp
  private steel=new Stamp('mace')
  private shield=new Stamp('heater',brass)
  private signal=new Stamp('warn',brass)
  private guard=new Stamp('brace')
  private grip=new T.Vector3()
  private rearCuff=new Stamp('cuff')
  private secondGrip=new T.Object3D()
  private sling=new Stamp('mace')
  private wave:Stamp[]=[]
  private badge=new Stamp('mantle',brass)
  private sign:string
  private tool:string
  private chest:Stamp
  private worn=false
  setTravelWorn(worn:boolean){this.worn=worn}

  constructor(readonly type:KnightType,faction:Faction='iron',captain=false,rival=false,private readonly boss?:Boss) {
    const colors=type==='player'?silver:faction==='salt'?salt:faction==='pale'?violet:faction==='lamp'?brass:rust
    this.sign=boss??(rival?'radan':type==='spear'?'pikeman':type)
    this.tool=boss==='weight'?'headsman':({player:'mace',warden:'sword',spear:'spear',armiger:'hammer',hook:'crook',bow:'longbow',duelist:'sword',lamp:'lantern'})[type]
    this.root.scale.y=boss==='weight'?1.16:boss?1.08:type==='spear'?1.11:1
    this.root.add(this.feetShade,this.torso,...this.legs,this.signal,this.guard)
    const suit=type==='player'?'plate':'coat-'+this.sign
    this.chest=new Stamp(suit+'-chest',colors)
    this.skirt=new Stamp(suit+'-skirt',colors)
    this.pelvis.add(this.skirt,new Stamp('belt',colors))
    this.root.add(this.pelvis)
    this.torso.add(this.chest,this.sling)
    this.sling.position.set(-.32,.06,-.31)
    this.sling.rotation.z=.48
    this.sling.intensity=.78
    mount(this.torso,'plate','neck',this.helmet)
    this.head=new Stamp(this.sign,colors)
    this.head.scale.setScalar(1.12)
    this.helmet.add(this.head)
    mount(this.torso,'plate','cape',this.cloak,-.28)
    this.cloak.add(new Stamp('yoke',colors))
    this.tails=new Stamp('tails',colors)
    mount(this.cloak,'yoke','hem',this.tails)
    if(captain||boss||type==='armiger'){
      this.badge.position.y=.78
      this.badge.scale.x=boss==='weight'?1.55:1.23
      this.torso.add(this.badge)
    }
    mount(this.torso,'plate','shoulder',this.frontArm,.28)
    mount(this.torso,'plate','off',this.rearArm,-.19)
    this.frontArm.position.x=-.175
    for(const arm of [this.frontArm,this.rearArm]){
      const shoulder=new Stamp('pauldron',colors)
      const sleeve=new Stamp('sleeve',colors)
      if(arm===this.rearArm)shoulder.intensity=sleeve.intensity=.72
      arm.add(sleeve,shoulder)
    }
    mount(this.frontArm,'arm','elbow',this.forearm,.01)
    this.forearm.add(new Stamp('vambrace',colors),new Stamp('patch',colors))
    mount(this.forearm,'cuff','grip',this.weapon,.02)
    this.steel.colors=type==='player'?silver:brass
    this.weapon.add(this.steel,this.secondGrip)
    mount(this.forearm,'cuff','grip',new Stamp('knuckle',colors),.02)
    this.secondGrip.position.z=.15
    this.rearCuff.plate='vambrace'
    this.rearCuff.colors=colors
    this.rearHand=new Stamp('hand',colors)
    mount(this.rearCuff,'cuff','grip',this.rearHand)
    mount(this.rearArm,'arm','elbow',this.rearCuff,.025)
    mount(this.rearCuff,'cuff','grip',this.shield,.38)
    this.legs.forEach((leg,i)=>{
      leg.position.set(i?-.16:.16,1.07,i?-.21:-.08)
      leg.add(new Stamp('thigh',colors))
      mount(leg,'thigh','knee',this.shins[i],.01)
      const shin=new Stamp('greave',colors)
      const shoe=new Stamp('sabatons',colors)
      if(i)shin.intensity=shoe.intensity=.69
      this.shins[i].add(shin)
      mount(this.shins[i],'greave','ankle',this.feet[i],.01)
      this.feet[i].add(shoe)
    })
    this.signal.position.set(.12,2.95,.8)
    this.guard.position.set(.96,1.82,.85)
    if(type==='armiger') for(let i=0;i<32;i++){
      const mark=new Stamp('wave',brass)
      mark.position.set(.1+i*.2,.16,.4)
      this.root.add(mark)
      this.wave.push(mark)
    }
    this.root.traverse(node=>{if(node instanceof Stamp){node.pulse=this.pulse;this.parts.push(node)}})
  }

  resetAppearance(){
    this.motion.reset()
    this.wetness=0
    this.pulse.z=0;this.source=undefined
    for(const part of this.parts){part.wear.reset();part.wet=0}
  }
  soak(value:number){
    this.wetness=clamp(value,0,1)
    for(const part of this.parts)part.wet=this.wetness
  }
  impact(x:number,y:number,region:string,force:number){
    const part=region==='helmet'?this.head:region==='shield'&&this.shield.visible?this.shield:
      region==='spear'?this.steel:this.chest
    if(force>=.65)this.source=part
    const a=plates[part.plate]
    const v=part.worldToLocal(this.impactPoint.set(x,y,0))
    const w=a.cell*.71
    // Collision reports the near face of the body. Project that point
    // into the struck fitting and keep the scratch inside its outline.
    part.wear.mark(clamp(v.x,(.24*a.rows[0].length-a.pivot[0])*w,(.76*a.rows[0].length-a.pivot[0])*w),
      clamp(v.y,(a.pivot[1]-.75*a.rows.length)*a.cell,(a.pivot[1]-.27*a.rows.length)*a.cell),force)
  }

  pose(p: Pose) {
    const wield = p.wield ?? 'mace'
    const two = weapons[wield].two
    const stowed = !!p.binding || p.traversal === 'chain' || p.mantle || p.traversal === 'vault' || p.traversal === 'slide'

    const disarmed=p.spear==='broken'
    const oldShield=this.shield.plate,oldWeapon=this.steel.plate
    this.head.plate=p.helmet==='broken'?'bare':p.helmet==='damaged'?(plates['dent-'+this.sign]?'dent-'+this.sign:'dent'):this.sign
    this.chest.intensity=p.hurt?.83:1
    this.steel.plate=this.type==='player'?identity(p.equipped??wield):disarmed?'knife':p.spear==='damaged'?'split':this.tool
    this.sling.plate=this.steel.plate
    this.sling.visible=!!((p.traversal==='chain'||p.mantle)&&!p.death&&!p.yielding)
    this.sling.position.y=wield==='spear'?-.56:wield==='hammer'?-.16:.06
    this.sling.rotation.z=wield==='spear'?.7:.48
    this.weapon.visible=!p.yielding && p.death<=0 && !stowed
    this.badge.intensity=p.second?1.24:this.worn?.62:.86
    this.shield.visible=!p.yielding&&(this.type==='player'?!!p.carried&&!two&&!stowed:!!p.shield)
    this.shield.plate=p.guardId?identity(p.guardId):p.carried??(p.shield==='damaged'?'crack':p.shield==='broken'?'shard':'heater')
    if(this.type==='player'&&this.shield.plate!==oldShield)this.shield.wear.reset()
    if(this.type==='player'&&this.steel.plate!==oldWeapon)this.steel.wear.reset()
    this.shield.scale.setScalar(this.shield.plate.startsWith('buckler')?.9:1)
    this.shield.position.z=p.guarding?.82:.47
    this.guard.position.set(.96,1.82,.85)
    this.guard.visible=!!(p.parryAccent||p.parry||p.guarding||p.binding)
    this.guard.plate=p.binding?'linen':p.parryAccent?'bind':'brace'
    for(const mark of this.wave)mark.visible=mark.position.x<(p.groundTell??0)
    const dt=clamp(p.dt??1/60,0,.075)
    const exposure=p.rain??0
    this.soak(this.wetness+(exposure-this.wetness)*(1-Math.exp(-dt*(exposure>this.wetness?1.85:.44))))
    for(const part of this.parts)part.wear.tick(dt)
    const facing=this.root.scale.x<0?-1:1
    const motion=this.motion
    const dash=Math.abs(p.dodge)
    const air=!p.grounded
    this.feetShade.visible=!air&&!p.death
    this.feetShade.scale.x=1.24+.38*motion.speed+.63*dash
    const low=p.traversal==='slide'||p.traversal==='crouch'
    const climbing=p.traversal==='chain'||p.mantle
    const down=p.death>0||p.yielding
    const locked=down||p.hurt||climbing||p.binding
    const action=locked?null:p.action
    motion.advance(dt,this.root.position.x,p.velocity,facing,p.grounded,p.landing>0?p.landing:0,dash)
    const rhythm=this.type==='duelist'?3.65:this.type==='armiger'?1.96:this.type==='player'?3.1:2.63
    const breath=Math.sin(p.time*rhythm)
    const stride=Math.sin(motion.phase*2*Math.PI)*motion.speed
    const landing=ease(p.landing/.2)
    const thrusting=this.type==='spear'&&!disarmed
    const heavy=this.type==='armiger'
    const defending=this.type==='warden'&&p.shield!=='broken'
    let stance=(thrusting?.31:heavy?.26:this.type==='duelist'?.235:.17)-.09*motion.turn
    let lean=-.055-.105*motion.speed*(1-dash)-motion.impulse*facing*.45*(1-dash)
    let hipX=.035*stride
    let dip=.035+.17*landing+(1-dash)*(.052*Math.abs(stride)+.05*motion.speed+.045*motion.turn)
    let arm=.39-.39*stride,elbow=1.05+.21*stride,rear=-.36+.48*stride
    let arc=wield==='spear'||thrusting?-1.4:wield==='sword'?-1.04:wield==='hammer'||heavy?-.28:-.79
    let lift=.015*breath
    if(heavy){dip+=.105;lean-=.115;arm=.12-.17*stride;elbow=1.3}
    if(thrusting){dip+=.09;arm=-.35;elbow=1.58;lean-=.075}
    if(defending){dip+=.07;rear=(p.ready?.77:.45)-motion.block*.38;lean+=motion.block*.17;arm=.16;arc=-.93}
    if(p.shield==='broken'){rear=-.94;lean-=.15;arm=.61;arc=-1.22}
    if(this.type==='duelist'){arm=.41-.18*stride;elbow=1.16;arc=-1.24;lean=p.velocity*facing<0?.14:-.075}
    if(this.type==='bow'){arm=.36;elbow=.81;arc=-.54}
    if(air){
      const ascent=ease((p.upward+3)/6)
      lean=mix(.095,-.21,ascent)-clamp(p.velocity*facing*.007,-.06,.06)
      arm=mix(.37,.78,ascent)
      rear=mix(1.18,-.82,ascent)
      dip=.045+clamp((p.upward-9)/3,0,1)*.12
    }
    if(p.guarding){
      lean=-.22+.14*motion.block;rear=.95-.48*motion.block
      dip+=.095;arm=.79;elbow=1.46;arc=-.28;stance=.275
      if(p.parry){rear+=.22;lean-=.08}
    }
    if(p.binding){arm=.86;elbow=2.05;rear=.7;lean=-.27;dip=.21}
    if(p.traversal==='vault'){lean=-.46;dip=.23;arm=-.39;rear=1.6}
    if(p.traversal==='kick'){lean=-.33;arm=1.2;rear=-.66}
    if(p.zip){lean=-.41;arm=1.04;rear=-1.2;arc=-1.12}
    if(landing>0)lean-=.22*landing
    const a=action
    if(motion.caught!==a)motion.caught=null
    const strokePose=a?stroke(a,this.type,this.steel.plate):null
    if(strokePose){
      const k=strokePose,t=k.weight
      arm=mix(arm,k.arm,t);elbow=mix(elbow,k.elbow,t)
      lean=mix(lean,k.lean,t);arc=mix(arc,k.arc,t)
      hipX+=k.x*t
      dip=mix(dip,k.dip+.03,t)
      stance+=.093*t
      rear=mix(rear,k.kind==='rush'?1.21:-.65,t)
      lift+=t*(.055*(1-k.release)-.045*Math.sin(k.recovery*Math.PI))
      if(motion.caught&&this.steel.plate==='sword'){
        const catchWeight=1-ease(k.recovery*2.2)
        arm=mix(arm,-1.59,catchWeight)
        elbow=mix(elbow,1,catchWeight)
        arc=mix(arc,-1.485,catchWeight)
        lean=mix(lean,.08,catchWeight)
      }
      if(k.kind==='bow'){
        rear=mix(rear,-.94,t)
        this.steel.plate=k.active?'bowLoose':k.wind>.35?'bowDraw':'longbow'
      }
    }
    if(p.duty&&!a&&!locked){
      const pull=.5+.5*Math.sin(p.time*3.5)
      if(p.duty==='brace'){dip=.25;lean=-.31;arm=.79;elbow=.88;arc=-2.02-.18*pull}
      if(p.duty==='toll'){lean=-.17;arm=.24;rear=.45+.57*pull;arc=-1.45}
      if(p.duty==='winch'){dip=.09;lean=-.23;rear=.8-.53*pull;arm=.05;arc=-1.77}
    }
    if(a?.embedded){
      const stuck=1-ease((a.time-stats(a).wind-stats(a).active-.47)/.32)
      lean=mix(lean,-.46,stuck);dip=mix(dip,.34,stuck)
      arm=mix(arm,.54,stuck);elbow=mix(elbow,.86,stuck);arc=mix(arc,-2.37,stuck)
    }
    if(a?.piece==='spear:river'&&a.technique==='spear'&&strokePose)hipX+=.24*strokePose.weight
    if(dash&&!locked){
      dip+=dash*(a?.09:.21)
      hipX+=p.dodge*.075
      lean-=p.dodge*(a?.08:.38)
      if(!a){arm+=.48*dash;rear-=.47*dash}
    }
    if(!a&&!down){
      lean+=(p.injured?-.07:0)+(p.attention??0)*-.058
      dip+=(p.recoil??0)*.24
      arm+=(p.parryAccent??0)*.51
    }
    if(low){lean=p.traversal==='slide'?-.94:-.71;dip=.56;arm=-.74;elbow=1.19;rear=.76;arc=-1.78}
    if(climbing){lean=p.mantle?-.49:-.12-(p.chainAim??0)*.14;dip=.105;hipX=-.29}
    if(p.hurt||motion.opened>.25&&!climbing&&!action){
      lean=.33+motion.opened*.16;arm=-.64;elbow=.67;rear=-1.12
      dip=.19;arc=-1.39
    }
    if(!climbing&&!down){
      lean-=motion.contact*.175
      hipX+=motion.contact*.062
      dip+=Math.abs(motion.contact)*.074
    }
    if(down){
      lean=p.yielding?-.33:.2;dip=p.yielding?.46:.12;arm=.39;elbow=.38;rear=-.43
    }
    this.root.rotation.z=facing*ease(p.death*3.3)*1.51
    const height=clamp(1.056-dip,.47,1.08)
    this.pelvis.position.set(hipX,height,0)
    this.pelvis.rotation.z=.097*stride-lean*.14+.046*motion.turn
    this.torso.position.set(hipX,height+lift,0)
    this.torso.rotation.z=lean-.047*stride+(a||dash?0:.034*motion.turn)
    this.helmet.rotation.z=-lean*.49-(a?0:(p.attention??0)*.12)+
      (p.speaking?Math.sin(p.speaking*5.1)*.023:0)+motion.turn*.12
    this.frontArm.position.y=.61+.016*breath-.046*stride+lift*.38-.031*landing
    this.rearArm.position.y=.60-.013*breath+.036*stride
    this.frontArm.rotation.z=arm
    this.forearm.rotation.z=elbow
    if(!action&&this.type==='bow')arc-=.1*breath
    this.weapon.rotation.z=arc-arm-elbow-this.torso.rotation.z
    if(this.shield.visible&&!p.guarding&&!defending&&p.shield!=='broken'&&!down){
      rear=mix(.24+.13*stride,-.08,strokePose?.weight??0)
    }
    this.rearArm.rotation.z=rear+(p.guarding?.2:.11)
    this.rearCuff.rotation.z=this.shield.visible?1.07:1.2
    this.shield.rotation.z=(p.guarding?-.22:.14)-this.rearCuff.rotation.z-.7*rear+motion.block*.36
    this.rearArm.position.x=.16
    this.secondGrip.visible=this.weapon.visible&&(two||thrusting||heavy)
    this.rearHand.position.z=0
    if(strokePose?.kind==='bow'){
      // Bowstring hand travels with the drawn nock, then returns to the belt.
      const nock=this.torso.worldToLocal(this.weapon.localToWorld(this.grip.set(-.42,0,0)))
      const aim=joint(nock.x-this.rearArm.position.x,nock.y-this.rearArm.position.y,.378,.27,1)
      const draw=strokePose.active?1-ease(strokePose.release):strokePose.weight
      this.rearArm.rotation.z=mix(rear,aim.angle,draw)
      this.rearCuff.rotation.z=mix(1.2,aim.flex,draw)
      this.rearHand.position.z=draw*.72
    }else if(climbing&&!down&&!p.hurt){
      // Target the chain axis in body space, then solve in shoulder space.
      const beat=p.climb?Math.sin(p.time*11):.85
      for(const side of [-1,1]){
        const target=this.grip.set(p.mantle?(p.ledgeX??.4):.022*side,
          p.mantle?(p.ledgeY??1.72):1.79+beat*side*.213,0)
        target.sub(this.torso.position).applyQuaternion(this.inverse.copy(this.torso.quaternion).invert())
        const upper=side===1?this.frontArm:this.rearArm
        const lower=side===1?this.forearm:this.rearCuff
        const pose=joint(target.x-upper.position.x,target.y-upper.position.y,.378,.27,side)
        upper.rotation.z=pose.angle;lower.rotation.z=pose.flex
      }
    }else if(this.secondGrip.visible){
      const tool=plates[this.steel.plate]
      this.secondGrip.position.y=(tool.pivot[1]-tool.anchors.support[1])*tool.cell
      const point=this.torso.worldToLocal(this.secondGrip.getWorldPosition(this.grip))
      this.rearHand.position.z=point.z-this.rearArm.position.z-this.rearCuff.position.z
      const shoulder=this.rearArm.position
      const dx=point.x-shoulder.x,dy=point.y-shoulder.y
      const distance=Math.hypot(dx,dy)
      const reach=(distance-clamp(distance,.109,.645))/Math.max(.00001,distance)
      shoulder.x+=dx*reach;shoulder.y+=dy*reach
      const solution=joint(point.x-shoulder.x,point.y-shoulder.y,.378,.27,1)
      this.rearArm.rotation.z=solution.angle
      this.rearCuff.rotation.z=solution.flex
    }
    this.cloak.rotation.z=motion.cape-lean*.43+.022*breath
    this.tails.rotation.z=clamp(motion.hem-motion.cape,-.32,.32)
    this.skirt.rotation.z=motion.hem*.39-.085*stride
    this.legs.forEach((leg,i)=>{
      const side=i?-1:1
      const phase=(motion.phase+i*.5)%1
      const swing=phase>.5
      // During support the foot travels backwards by the distance covered.
      const travel=motion.strideLength*(swing?-.25+.5*ease(phase*2-1):.25-phase)
      const raised=swing?Math.sin((phase-.5)*Math.PI*2):0
      const walk=motion.speed*(1-dash)
      let x=mix(side*stance-hipX,travel,walk)
      let footY=.143+raised*(.12+.12*clamp(Math.abs(p.velocity)/6,0,1))*walk
      let toe=-raised*.32*walk
      if(air||p.traversal==='vault'){
        x=side*(p.zip?.59:.32)
        footY+=i?.21:clamp(.28+p.upward*.016,.12,.51)
        toe=i?-.55:.17
      }
      if(climbing){x=i?-.19:.26;footY=i?.31:.55;toe=i?-.37:.14}
      if(dash){x=mix(x,side*.64*Math.sign(p.dodge),dash);toe-=i?.36*dash:0}
      if(low){x=i?-.57:.61;toe=i?-.55:.12}
      if(p.yielding){x=i?-.48:.48;footY=i?.21:.143;toe=i?-.93:0}
      leg.position.set(hipX+side*.147,height+side*.02*stride,i?-.19:-.035)
      const legPose=joint(x,footY-leg.position.y,.5032,.429,-1)
      leg.rotation.z=legPose.angle
      this.shins[i].rotation.z=legPose.flex
      this.feet[i].rotation.z=toe-legPose.angle-legPose.flex
    })
    this.signal.visible=this.type!=='player'&&!!a&&a.time<stats(a).wind
    if(a)this.signal.plate=guardable(a.kind)?'warn':parryable(a.kind)?'pierce':'jump'
    const charged=this.type==='player' && a?.kind==='heavy' && !a.released && a.charge>=.54
    if(locked||low||action)this.guard.visible=false
    if(this.type!=='player'&&!this.boss && vulnerableWind(a)){
      this.guard.visible=true
      this.guard.position.set(.12,2.57,.85)
      this.guard.plate='opening'
    }
    if(charged){
      this.guard.visible=true
      this.guard.plate='strain'
      this.root.worldToLocal(this.weaponPoint(this.guard.position))
      this.guard.position.y+=.16
      this.guard.position.z=.8
    }
    // Bind the short reflection on neighboring plates to the moving contact.
    const source=this.source
    if(source&&source.wear.age<.145&&source.visible&&!down){
      const {x,y,age,flash}=source.wear
      source.localToWorld(this.pulse.set(x,y,0))
      this.pulse.z=.52*flash*(1-age/.145)
    }else{
      this.source=undefined
      this.pulse.z=0
    }
    this.steel.intensity=p.reducedFlashes?1:charged?1.29:this.signal.visible||p.parryAccent?1.32:a&&a.time>=stats(a).wind&&a.time<stats(a).wind+stats(a).active?(a.kind==='charge'?1.36:1.13):1+Math.min(.17,(a?.charge??0)*.32)
  }

  skeleton():T.Object3D[][] {
    return [[this.pelvis,this.torso,this.helmet],
      [this.helmet,this.frontArm,this.forearm,this.weapon],
      [this.helmet,this.rearArm,this.rearCuff,this.rearHand],
      ...this.legs.map((leg,i)=>[this.pelvis,leg,this.shins[i],this.feet[i]])]
  }
  heldPlate(){return this.steel.plate}
  trailFamily():Weapon|undefined {
    if(!this.weapon.visible)return
    const id=this.steel.plate
    if(id==='split'||id==='spear')return 'spear'
    if(id==='headsman'||id.startsWith('hammer'))return 'hammer'
    if(id.startsWith('sword')||id==='knife')return 'sword'
    if(id==='mace')return 'mace'
  }

  weaponPoint(out:T.Vector3) {
    const a=plates[this.steel.plate]
    return this.weapon.localToWorld(out.set(0,a.pivot[1]*a.cell,.12))
  }

  dispose(){this.root.removeFromParent()}
}
