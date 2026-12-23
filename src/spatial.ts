// Right-handed, +Y up, +Z towards the face. Units match the campaign.
// Part pivots and anchors are model-local. Positions below are pivot-relative.
// Rotation is [pitch, yaw, roll] in degrees, applied in Three's YXZ order.
export type Triple = [number, number, number]
export const palette = {
  edge: 0xe0edf4, steel: 0x91aabc, blue: 0x536d80, iron: 0x435261,
  cloth: 0x344858, thread: 0x96a7ae, wood: 0x805035, skin: 0xc88d61, linen: 0xd8c398,
  moss: 0x5c624b, ash: 0xa99c9c, wine: 0x663634,
  coal: 0x191719, amber: 0xffcd72, rust: 0x984832, bone: 0xb4a48d,
  lining: 0x1a2736, brass: 0xe4ab5a, bronze: 0x956035, wrap: 0x9c5031, hide: 0x512e27,
}
export type Role = keyof typeof palette
export type Glyph = { char:string; role:Role; position:Triple; rotation:Triple; scale:Triple }
export type SpatialPart = { name:string; pivot:Triple; bind?:number[]; glyphs:Glyph[] }
export interface SpatialAsset {
  id:string
  label:string
  category:'helmet'|'weapon'|'body'|'shield'|'enemy'|'npc'
  mount:string
  anchors:Record<string,Triple>
  parts:SpatialPart[]
}
const round = (n:number) => Math.round(n * 1e6) / 1e6
const rad = Math.PI / 180

// Place a character by its centre in model space, store it relative to its part.
export function part(asset:SpatialAsset, name:string, y:number) {
  const glyphs:Glyph[]=[]
  asset.parts.push({name,pivot:[0,y,0],glyphs})
  function at(char:string,role:Role,x:number,h:number,z:number,w:number,t:number,d:number,
    yaw=0,pitch=0,roll=0) {
    glyphs.push({char,role,position:[round(x),round(h-y),round(z)],
      rotation:[pitch,round(yaw),roll],scale:[round(w),round(t),round(d)]})
  }
  // An explicit blank skips a station, e.g. the eye slit. The first
  // character faces +Z. Elliptical courses fit the longer skull profile.
  function ring(chars:string,role:Role,h:number,r:number,t:number,d:number,
    pitch=0,offset=0,aspect=1,spacing=.94) {
    const step=360/chars.length
    for(let i=0;i<chars.length;i++){
      const char=chars[i]
      if(char===' ')continue
      const a=(step*i+offset)*rad
      const slope=Math.atan2(Math.sin(a)*aspect,Math.cos(a))
      const width=2*r*Math.tan(step*rad/2)*Math.hypot(Math.cos(a),aspect*Math.sin(a))
      at(char,role,Math.sin(a)*r,h,Math.cos(a)*r*aspect,width*spacing,t,d,slope/rad,pitch)
    }
  }
  return {at,ring}
}

export function helmet():SpatialAsset {
  const a:SpatialAsset={id:'milos.watch-helm',label:'Watch helmet',category:'helmet',mount:'neck',
    anchors:{neck:[0,0,0],head:[0,.317,0],visor:[0,.329,.347]},parts:[]}
  // Dark staggered courses lie inside the outer ribs. The liner stops
  // above and below the aperture, leaving a real opening across the eyes.
  const liner=part(a,'Lining',.28)
  liner.ring('||||||||||||||||','lining',.151,.234,.245,.047,10,11.25,1.11,1.05)
  liner.ring('   ||||||||||   ','lining',.316,.251,.164,.041,0,11.25,1.11)
  liner.ring('||||||||||||||||','iron',.425,.243,.142,.049,-19,11.25,1.1)
  liner.ring('||||||||||||','iron',.53,.163,.153,.04,-53,15,1.1)
  const crown=part(a,'Crown',.43)
  crown.ring(' #/|=|#|+|#|=|/#','steel',.469,.271,.116,.041,-19,0,1.105,.97)
  crown.ring(' /|#|/ /|#|/','steel',.543,.214,.123,.044,-44,0,1.1)
  crown.ring(' |==| |==|','steel',.593,.131,.095,.03,-68,0,1.1)
  crown.ring('||||||||','edge',.614,.055,.074,.022,-82)
  crown.at('#','edge',0,.468,.314,.105,.108,.026,0,-18)
  crown.at('+','brass',0,.634,0,.078,.078,.018,0,-90)
  // Meridian and paired reinforcement at the temples.
  for(const [z,h,t,p] of [[.271,.546,.131,-44],[.158,.606,.127,-68]]){
    crown.at('I','edge',0,h,z,.062,t,.029,0,p)
    crown.at('I','blue',0,h,-z,.062,t,.029,180,p)
  }
  const brow=part(a,'Brow',.39)
  brow.ring('====================','blue',.396,.296,.082,.046,0,0,1.12,1)
  brow.ring('--------------------','edge',.369,.305,.029,.027,0,0,1.12,1)
  brow.ring('  +  +  +   +  +  + ','brass',.403,.322,.039,.016,0,0,1.12,.42)
  brow.at('+','brass',0,.398,.358,.111,.099,.025)
  const visor=part(a,'Visor',.29)
  visor.ring('    #|#||#|#    ','blue',.321,.278,.092,.034,0,11.25,1.12,.88)
  visor.ring('------            ------','edge',.286,.294,.025,.024,0,7.5,1.15,1)
  visor.at('I','steel',0,.326,.352,.054,.096,.038)
  visor.at('V','edge',0,.241,.349,.103,.106,.035,0,12)
  const cheeks=part(a,'Cheeks',.172)
  cheeks.ring('V##|[|||=|||]|##','blue',.174,.26,.202,.041,12,0,1.16)
  cheeks.ring('  //I IIIII I\\\\ ','steel',.167,.283,.184,.029,13,0,1.145,.87)
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const a=(12+j*10)*side
      cheeks.at('|',j===0?'edge':'steel',Math.sin(a*rad)*.287,.185,Math.cos(a*rad)*.335,
        .027,.152-j*.018,.027,a,14,side*-6)
    }
    cheeks.at(side===1?'[':']','steel',side*.265,.19,-.035,.104,.18,.035,90*side,12)
    visor.at('O','steel',side*.301,.324,.039,.142,.142,.045,90*side)
    visor.at('+','brass',side*.327,.324,.039,.073,.073,.024,90*side)
  }
  cheeks.at('+','edge',0,.126,.31,.101,.123,.025,0,16)
  const rear=part(a,'Nape',.21)
  rear.ring('     /[  ]/     ','steel',.204,.285,.146,.031,4,11.25,1.155,.85)
  rear.ring('     ======     ','blue',.116,.282,.072,.039,-18,11.25,1.135)
  rear.at('I','edge',0,.234,-.333,.072,.234,.03,180)
  rear.at('O','brass',0,.201,-.353,.053,.053,.018,180)
  const rim=part(a,'Lower rim',.054)
  rim.ring('================','steel',.056,.255,.068,.044,7,0,1.19,1)
  rim.ring('----------------','iron',.019,.25,.035,.048,0,0,1.19,1)
  rim.ring(' +  +  + +  +  +','brass',.056,.278,.036,.016,0,0,1.19,.35)
  return a
}

export function mace():SpatialAsset {
  const a:SpatialAsset={id:'milos.watch-mace',label:'Watch mace',category:'weapon',mount:'grip',
    anchors:{grip:[0,0,0],support:[0,.212,0],head:[0,.764,0],tip:[0,1.013,0]},parts:[]}
  const grip=part(a,'Grip',0)
  grip.ring('||||||','hide',.016,.043,.303,.026)
  for(let i=0;i<4;i++)grip.ring('XXXXXX',i%2?'wrap':'bronze',-.094+i*.076,.059,.073,.018,0,i%2*30)
  grip.ring('======','brass',.177,.063,.042,.023)
  const pommel=part(a,'Pommel',-.147)
  pommel.ring('======','bronze',-.142,.065,.045,.031)
  pommel.ring('VVVVVV','steel',-.179,.046,.062,.034,32)
  const shaft=part(a,'Haft',.31)
  shaft.ring('||||||','iron',.339,.043,.297,.028)
  shaft.ring('I I I ','steel',.336,.052,.268,.018)
  shaft.ring('------','bronze',.226,.054,.024,.018)
  shaft.ring('------','bronze',.451,.054,.024,.018)
  const neck=part(a,'Collar',.5)
  neck.ring('||||||||','blue',.52,.084,.111,.037,31)
  neck.ring('========','brass',.491,.079,.046,.029)
  neck.ring('--------','edge',.562,.116,.042,.04)
  const head=part(a,'Head',.764)
  head.ring('||||||||','iron',.765,.123,.346,.061)
  head.ring('#=#=#=#=','blue',.76,.148,.23,.031)
  head.ring('========','steel',.656,.145,.061,.029,0,22.5)
  head.ring('========','steel',.864,.145,.061,.029,0,22.5)
  head.ring('O+X+O+X+','brass',.76,.169,.099,.024,0,0,1,.74)
  const fins=part(a,'Flanges',.76)
  for(let i=0;i<8;i++){
    const yaw=i*45+22.5,s=Math.sin(yaw*rad),c=Math.cos(yaw*rad)
    // Each bracket faces across a fin. The outward I forms its striking edge.
    fins.at(']','iron',s*.173,.76,c*.173,.119,.265,.051,yaw-90)
    fins.at('I','steel',s*.223,.76,c*.223,.081,.207,.042,yaw)
    for(const sign of [-1,1]){
      fins.at('I','steel',s*.179,.76+sign*.141,c*.179,.078,.15,.04,yaw,-sign*44)
      fins.at('-','edge',s*.247,.76+sign*.084,c*.247,.074,.027,.012,yaw)
    }
  }
  const cap=part(a,'Finial',.944)
  cap.ring('IIIIIIII','blue',.935,.107,.081,.042,-39)
  cap.ring('========','brass',.969,.071,.045,.035)
  cap.at('+','edge',0,.995,0,.115,.115,.036,0,-90)
  return a
}

export const registry = [helmet(),mace()]
