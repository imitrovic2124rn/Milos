import * as T from 'three'
import { part, registry, type Role, type SpatialAsset, type Triple } from './spatial'
import { plates, pitch } from './plates'
import { fittings, forged, title, weaponIds, shieldIds } from './kit'

// The production key remains the plate ID at the animated joint. No kit IDs,
// plate dimensions, gameplay sockets or saved values are remapped.
export const models=new Map<string,SpatialAsset>([['player',registry[0]],['mace',registry[1]]])
function asset(id:string,category:SpatialAsset['category'],label:string){
  const plate=plates[id]
  const mount=category==='helmet'?'neck':category==='weapon'||category==='shield'?'grip':'joint'
  const anchors:Record<string,Triple>={[mount]:[0,0,0]}
  for(const [key,[x,y]] of Object.entries(plate.anchors))
    anchors[key]=[(x-plate.pivot[0])*plate.cell*pitch,(plate.pivot[1]-y)*plate.cell,0]
  if(category==='weapon')anchors.head=[0,plate.pivot[1]*plate.cell*.8,0]
  if(category==='helmet')anchors.head=[0,.28,0]
  const result:SpatialAsset={id:'watch.'+id.toLowerCase().replace(':','.'),category,label,mount,anchors,parts:[]}
  if(models.has(id))throw Error('Duplicate fitting '+id)
  models.set(id,result)
  return result
}
type Piece=ReturnType<typeof part>
// Convex courses with a darker return, shaped sides and a second, staggered
// backing of iron or cloth strokes. Width and centre change with each course.
function course(p:Piece,ink:string,role:Role,x:number,y:number,width:number,h:number,depth:number,
                backing:Role='iron',z=0,bend=.27){
  const step=width/ink.length
  const skin=Math.min(.053,depth*.36)
  for(let i=0;i<ink.length;i++){
    const t=(i+.5)*2/ink.length-1
    if(ink[i]===' ')continue
    p.at(ink[i],role,x+t*width*.5,y,z+depth*(.5-bend*t*t),step*.98,h,skin,34*t*bend*3)
  }
  const count=Math.max(2,Math.ceil(width/.19))
  for(let i=0;i<count;i++){
    const t=(i+.5)*2/count-1
    p.at('|',backing,x+t*width*.475,y,z-depth*.065,width/count*.93,h*.96,depth*(.7-.23*t*t),t*13)
    p.at(i%2?'=':'[',role,x+t*width*.48,y,z-depth*(.46-.13*t*t),width/count*.93,h*.93,skin,-180-t*18)
  }
  for(const side of [-1,1])p.at('=',backing,x+side*width*.46,y,z,depth*.64,h,skin,side*90)
}

const device:Record<string,string>={
  plate:'+',warden:'=',pikeman:'|',armiger:'#',duelist:'X',bow:'/',hook:']',lamp:'O',
  march:'+',sluice:'V',weight:'O',bell:'#',radan:'X',
}
for(const [sign,mark] of Object.entries(device)){
  const suit=sign==='plate'?'plate':'coat-'+sign
  const heavy=['armiger','weight','sluice'].includes(sign)
  const width=heavy?.99:sign==='duelist'||sign==='bow'?.79:.89
  const chest=asset(suit+'-chest','body',sign+' · cuirass')
  const ribs=part(chest,'Breastplate',.42)
  course(ribs,'[=++=]','steel',0,.637,width*.87,.159,.386)
  course(ribs,'[/#'+mark+'#\\]','blue',0,.439,width,.246,.418)
  course(ribs,'\\===/','steel',0,.23,width*.82,.153,.36)
  course(ribs,'X|X|X','cloth',0,.081,width*.695,.141,.303,'hide')
  const crest=part(chest,'Emblem',.424)
  crest.at('V','edge',.056,.467,.237,.382,.324,.048)
  crest.at(mark,'brass',.059,.501,.265,.15,.152,.037)
  if(heavy)for(const side of [-1,1])crest.at('O','bronze',side*.296,.503,.198,.136,.136,.042,side*25)
  const skirt=part(asset(suit+'-skirt','body',sign+' · tassets'),'Lames',0)
  course(skirt,'[|'+mark+'|]','cloth',0,.003,.695,.237,.332,'hide')
  course(skirt,'=+=+=','steel',0,-.126,.752,.074,.349)
}
function body(id:string,label:string){
  return part(asset(id,'body',label),label,0)
}
const girdle=body('belt','Belt')
course(girdle,'==|==','hide',0,-.02,.672,.132,.383,'hide',.055)
girdle.at('O','brass',.065,-.024,.261,.19,.165,.036)
const shoulder=body('pauldron','Shoulder')
course(shoulder,'/|\\','edge',0,.116,.323,.112,.255)
course(shoulder,'[+#]','steel',0,-.016,.463,.189,.344)
course(shoulder,'===','blue',0,-.151,.432,.086,.34)
shoulder.at('O','brass',.014,-.023,.186,.11,.11,.028)
const arm=body('sleeve','Mail sleeve')
course(arm,'##','blue',0,-.154,.259,.321,.208)
course(arm,'XX','iron',0,-.365,.22,.148,.21)
const cuff=body('vambrace','Vambrace')
course(cuff,'[=]','steel',0,-.091,.26,.243,.225)
course(cuff,'=+=','bronze',0,-.221,.222,.065,.219)
const patch=body('patch','Elbow')
patch.at('O','edge',0,.01,.134,.187,.187,.048)
patch.at('+','blue',0,.01,.15,.104,.104,.043)
for(const id of ['hand','knuckle']){
  const hand=body(id,id==='hand'?'Supporting hand':'Gauntlet')
  course(hand,'[|]',id==='hand'?'hide':'steel',0,0,.234,.174,.162,'hide',.026)
  hand.at('=','bronze',.058,-.039,.133,.109,.101,.034)
}
const thigh=body('thigh','Cuisses')
course(thigh,'[X]','blue',0,-.163,.321,.316,.305)
course(thigh,'=|=','steel',0,-.4,.269,.16,.264)
const shin=body('greave','Greave')
course(shin,'[O]','steel',0,-.041,.302,.199,.267)
course(shin,'/|\\','blue',0,-.265,.231,.287,.223)
shin.at('|','edge',.056,-.264,.127,.042,.26,.04)
const shoe=body('sabatons','Sabatons')
course(shoe,'[=]','steel',0,.048,.283,.189,.242)
course(shoe,'[==+]','blue',.101,-.064,.485,.124,.253)
course(shoe,'----','coal',.101,-.127,.485,.031,.248,'coal')

for(const id of ['yoke','tails','mantle']){
  const scarf=body(id,id==='mantle'?'Mantle':id==='yoke'?'Cloak':'Hem')
  const yoke=id==='yoke',tail=id==='tails'
  const rows=yoke?4:3
  for(let i=0;i<rows;i++){
    const x=yoke?-.097-i*.058:tail?-.111-i*.069:0
    const w=yoke?.37+i*.069:tail?.592-i*.119:.743-i*.077
    course(scarf,i%2?'//|/':'|/|/','cloth',x,-.086-i*.158,w,.18,.115,'hide',0,.1)
    if(i>0||!yoke)scarf.at(i%2?'X':'+',id==='mantle'?'brass':'thread',x+(i%2?-.066:.063),-.085-i*.159,.088,.094,.107,.019)
  }
}

// Closed helms have a staggered coif behind the sight, an open front slit,
// and a separate crest. Keep helm damage visible on both sides of the rig.
for(const sign of Object.keys(device).filter(k=>k!=='plate')){
  const heavy=['weight','armiger','warden'].includes(sign)
  const r=heavy?.306:.257
  const helm=asset(sign,'helmet',sign+' helm')
  const hood=sign==='lamp'||sign==='bow'
  const skull=part(helm,'Skull',.4)
  skull.ring('||||||||||','lining',.395,r*.78,.23,.065,-18,18)
  skull.ring('[/|\\[/|\\[/|\\','steel',.411,r*.923,.158,.056,-23)
  skull.ring('||||||||','blue',.494,r*.57,.193,.056,-57)
  skull.at(device[sign],'brass',0,.426,r+.021,.132,.127,.038,0,-18)
  const brim=part(helm,'Brow',.319)
  brim.ring('============',hood?'wood':'edge',.336,r*(sign==='hook'||sign==='bow'?1.23:1.04),.085,.064)
  const face=part(helm,'Ventail',.123)
  face.ring('   |||||||  ','iron',.248,r*.94,.14,.053)
  face.ring('||||||||||','lining',.109,r*.76,.202,.069,12,18,1.13)
  face.ring(heavy?'#||##||##||#':'V::[/|#|\\]::','blue',.115,r*.918,.182,.048,16,0,1.13)
  face.ring('------------','steel',.033,r*.82,.044,.048,0,0,1.18)
  face.at(heavy?'#':'|','bronze',0,.231,r*1.1,heavy?.116:.055,.15,.036)
  const crest=part(helm,'Crest',.511)
  if(sign==='radan'||sign==='duelist'){
    for(let i=0;i<5;i++)crest.at('/','rust',0,.568+.106*Math.sin(i*.86),.07-i*.113,.187,.151,.093,90,0,i*22-33)
  }else if(sign==='march'||sign==='bell'||sign==='weight'){
    for(let i=0;i<6;i++){
      const x=Math.sin(i*Math.PI/3)*r*.9,z=Math.cos(i*Math.PI/3)*r*.9
      crest.at('|','bronze',x,.531,z,.056,.296,.052,60*i)
      crest.at(sign==='weight'?'O':'V','brass',x,.663,z,.133,.147,.048,60*i)
    }
  }else if(hood){
    crest.ring('   |||||||  ','cloth',.241,.281,.513,.052)
    crest.ring('///////////','cloth',.497,.176,.238,.037,-54)
    for(const s of [-1,1])face.at(sign==='lamp'?'O':':',sign==='lamp'?'amber':'bone',s*.096,.253,.224,.086,.067,.036,s*22)
  }else{
    crest.ring('||||||','steel',.548,.089,.173,.042,-36)
    if(sign==='pikeman'||sign==='sluice')crest.at('V','edge',0,.621,0,.155,.192,.1,0,0,180)
  }
}
for(const id of Object.keys(plates).filter(id=>id==='dent'||id.startsWith('dent-'))){
  const base=models.get(id==='dent'?'player':id.slice(5))!
  const damaged=asset(id,'helmet',base.label+' · dented')
  damaged.parts=structuredClone(base.parts)
  for(const row of damaged.parts)for(const g of row.glyphs){
    const [x,y,z]=g.position
    if(x<-.05||z<.018||y+row.pivot[1]<.18)continue
    g.position[2]*=.73
    g.rotation[2]+=21
    g.role='iron'
  }
  const fracture=part(damaged,'Fracture',.3)
  fracture.at('/','coal',.102,.38,.284,.19,.242,.034,24)
  fracture.at('/','rust',.082,.404,.301,.083,.147,.026,24)
}
for(const id of ['bare','iven','ferryman','olan','ena','mara','tender']){
  const a=asset(id,'helmet',id+' · head')
  const face=part(a,'Face',.226)
  face.ring('||||||||||','wrap',.196,.16,.29,.076,7,18,1.06)
  face.ring('[==]||||||','skin',.187,.197,.225,.041,6,-54,1.09)
  for(const s of [-1,1]){
    face.at('-','coal',s*.091,.247,.219,.113,.047,.048,22*s)
    face.at('.','linen',s*.09,.247,.245,.042,.042,.025,22*s)
  }
  face.at('/','skin',0,.19,.249,.069,.123,.085)
  const hair=part(a,'Hair and headdress',.365)
  const tone=id==='ena'?'linen':id==='mara'?'rust':id==='tender'?'blue':'hide'
  hair.ring('||||||||||',tone,.352,.21,.19,.065,-18)
  hair.ring('//////////',tone,.445,.125,.188,.055,-56)
  hair.at('#',tone,0,.492,0,.159,.166,.036,0,-90)
  hair.ring('   |/|/|/|  ',tone,.191,.235,id==='ena'?.52:.241,.053)
  if(id==='mara')for(let i=0;i<6;i++)hair.at('O',tone,.109,.33-.109*i,-.227-.042*Math.sin(i),.176,.17,.114,78)
  if(['ferryman','tender','iven'].includes(id))hair.ring('------------',id==='tender'?'steel':'wood',.326,.262,.078,.118)
  if(['olan','ena'].includes(id))hair.at('+','brass',0,.386,.265,.135,.127,.033)
  if(['ferryman','tender','olan'].includes(id))face.ring('V/V      V\\V',id==='tender'?'bone':'hide',.077,.193,.218,.066,16,15,1.1)
  else face.at('-','hide',0,.095,.221,.115,.024,.032)
}
for(const id of ['robe','veil','apron']){
  const a=asset(id,'body',id)
  const dress=part(a,'Gown',-.8)
  const tone=id==='veil'?'linen':id==='apron'?'wood':'cloth'
  for(let i=0;i<7;i++){
    const width=[.761,.634,.58,.586,.667,.731,.83][i]
    course(dress,i===2?'==O==':i%2?'//|\\\\':'|/|\\|',i===2?'wood':tone,0,-.128-i*.246,width,.252,.391,'hide')
    dress.at(i===2?'O':i%2?':':'+',id==='veil'?'bronze':'brass',0,-.12-i*.247,.243,.123,.126,.038)
  }
  const arms=part(a,'Sleeves',-.138)
  for(const s of [-1,1]){
    course(arms,'[|]',tone,s*.373,-.242,.224,.399,.243,'hide')
    course(arms,'XX',id==='veil'?'bone':'wood',s*.38,-.52,.204,.185,.251,'hide')
    // PersonRig moves the other hand with the carried tool or speaking gesture.
    if(s<0){
      arms.at('O','skin',s*.376,-.739,.078,.163,.149,.146)
      course(arms,'==','bronze',s*.38,-.653,.237,.111,.257)
    }else if(id==='veil'){
      arms.at('-','bone',.284,-.501,.196,.297,.122,.142,0,0,-21)
      arms.at('=','bronze',.216,-.467,.24,.094,.148,.084,0,0,-21)
    }else course(arms,'==','bronze',s*.38,-.62,.237,.111,.257,'hide',.083)
    course(arms,'||','wrap',s*.207,-1.659,.273,.19,.286)
  }
  if(id==='apron'){
    course(dress,'[#X#]','wrap',0,-.943,.576,.474,.097,'coal',.241)
    dress.at('=','bone',0,-1.129,.315,.517,.074,.022)
    dress.at('+','brass',.19,-.84,.305,.074,.104,.024)
  }
}
const beads=body('beads','Prayer beads')
course(beads,'[|]','skin',0,0,.142,.114,.088,'wrap',-.048)
beads.at('O','bronze',0,0,0,.142,.14,.065)
beads.at(':','brass',0,-.103,.02,.055,.109,.031)
beads.at('+','brass',0,-.218,.018,.114,.132,.041)
const awl=body('awl','Mason’s awl')
course(awl,'[|]','skin',0,-.058,.169,.109,.122,'wrap',-.041)
awl.at('X','wood',0,-.088,0,.118,.216,.081)
awl.at('/','edge',.055,.088,0,.138,.216,.046)
const linen=body('linen','Bandage')
course(linen,'[=+]','linen',0,0,.441,.226,.195,'hide')

const marks:Record<string,string>={gate:']',foundry:'#',warden:'X',tender:'+',vault:'V',
  march:'#',lookout:'/',cistern:'=',petition:'O',river:':',archive:'[',crypt:'X'}
for(const id of [...shieldIds,...Object.keys(forged),'crack','shard']){
  const [family,die]=id.split(':')
  const a=asset(id,'shield',id==='crack'?'Fractured heater':id==='shard'?'Shield remnant':title(id))
  const disk=family==='buckler',tower=family==='tower',crack=id==='crack'
  const widths=disk?[.355,.574,.68,.723,.68,.574,.355]:tower?[.598,.738,.738,.738,.738,.738,.738,.738,.619]:
    id==='shard'?[.343,.293,.147]:[.715,.773,.764,.598,.393,.179]
  const wood=part(a,'Staves',0),rim=part(a,'Binding',0)
  const cell=disk?.104:plates[id].cell
  widths.forEach((w,i)=>{
    const y=((disk?3.5:plates[id].pivot[1])-.5-i)*cell
    const x=crack&&i<2?-.075:0
    const width=w+2*x
    if(disk){
      course(wood,i%2?'[===]':'[|||]','iron',0,y,width,cell,.12,'coal')
      return
    }
    course(wood,i===0||i===widths.length-1?'=====':i%2?'[|||]':'[=|=]',i===0?'brass':'blue',x,y,width,cell,.176,'wood')
    for(const side of [-1,1])rim.at('|',i%3?'bronze':'brass',x+side*(width-.067)/2,y,.091,.062,cell,.055,side*21)
    if(i!==0&&i!==widths.length-1)rim.at(die?marks[die]:'|','steel',x,y,.128,.101,cell,.029)
  })
  if(disk)for(let i=0;i<20;i++){
    const t=i*Math.PI/10
    const sin=Math.sin(t),cos=Math.cos(t)
    rim.at('-','steel',.331*sin,.331*cos,.075,.108,.054,.064,0,0,-18*i)
    rim.at(i%5===0?'#':'=','bronze',.272*sin,.272*cos,.091,.082,.069,.038,0,0,-18*i)
    if(i%5===0)rim.at('+','brass',.291*sin,.291*cos,.121,.071,.082,.033,0,0,-18*i)
  }
  const boss=part(a,'Umbo',0)
  boss.at('O','bronze',0,0,.143,.298,.287,.088)
  boss.at(marks[die]??'+','brass',0,0,.19,.173,.166,.056)
  if(crack)boss.at('/','coal',.125,.114,.207,.235,.434,.037)
  boss.at('[','hide',0,0,-.174,.226,.308,.092,90)
}

for(const id of [...weaponIds,...Object.keys(fittings),'split','knife','crook','headsman','lantern','longbow','bowDraw','bowLoose']){
  if(id==='mace')continue
  const [family,die]=id.split(':')
  if(family==='mace'){
    const vesper=structuredClone(registry[1])
    vesper.label=title(id)
    vesper.id='watch.mace.vesper'
    for(const p of vesper.parts)if(p.name==='Head')for(const g of p.glyphs){
      if(g.char==='O')g.char='V'
      g.role=g.role==='blue'?'bronze':g.role==='steel'?'brass':g.role
    }
    models.set(id,vesper)
    continue
  }
  const a=asset(id,'weapon',weaponIds.some(w=>w===family)?title(id):id)
  const plate=plates[id],tip=plate.pivot[1]*plate.cell
  const mark=marks[die]??'+'
  if(id.startsWith('bow')||id==='longbow'){
    const bow=part(a,'Limbs',0)
    const string=part(a,'String',0)
    const pull=id==='bowDraw'?.462:.177
    for(const s of [-1,1]){
      for(let n=0;n<4;n++){
        const x=-.011*n*n
        bow.at('|','wood',x,s*(.07+n*.134),0,.086,.153,.079,0,0,s*(n*9+1))
        bow.at(n===3?'=':'/','brass',x,s*(.07+n*.134),.046,.065,.091,.017)
      }
      string.at('|','bone',-(pull+.139)/2,.272*s,0,.019,Math.hypot(.544,pull-.139),.019,0,0,-s*Math.atan2(pull-.139,.544)*180/Math.PI)
    }
    if(id!=='bowLoose'){
      string.at('-','wood',.108-pull*.5,0,.057,.416+pull,.034,.035)
      string.at('V','steel',.342,0,.061,.108,.121,.047,0,0,90)
    }
    continue
  }
  const spear=family==='spear'||id==='split',blade=family==='sword'||id==='knife'
  const axe=id==='headsman'
  const grip=part(a,'Handle',0)
  const h=blade?tip*.082:spear?tip-.482:tip-.25
  grip.ring('||||||',blade?'iron':'wood',(h-.173)*.5,.045,h+.173,.029)
  for(let i=0;i<4;i++)grip.ring('XXXX',i%2?'bronze':'hide',-.109+i*.071,.061,.073,.025,0,i*45)
  grip.ring('======','brass',-.164,.067,.062,.035)
  if(spear||axe||family==='hammer'){
    for(const y of [.31,h-.14])grip.ring('======','bronze',y,.051,.093,.041)
    if(spear){
      for(const y of [.648,1.915,2.511]){
        grip.ring('//////','hide',y,.053,.139,.015)
        grip.ring('------','bronze',y-.081,.057,.025,.016)
      }
    }
    if(id==='split')grip.ring('//////','edge',1.106,.065,.208,.032)
  }
  if(blade||spear){
    const guard=part(a,'Guard',h)
    if(blade)course(guard,'[=+=]','bronze',0,h,id==='knife'?.317:.684,.088,.132)
    else guard.ring('======','brass',h,.074,.089,.034)
    guard.at(mark,'brass',0,h,.102,.135,.137,.046)
    const edge=part(a,'Blade',h)
    const rows=family==='sword'?9:4
    const dy=(tip-h-.034)/rows
    for(let i=0;i<rows;i++){
      const t=i/(rows-1),y=h+.034+dy*(i+.5)
      const w=(spear?.25:die==='march'?.224:id==='knife'?.157:.193)*(i===rows-1?.46:spear&&i===0?.56:1-.21*t)
      if(i===rows-1){
        edge.at('V','edge',0,y,0,w*1.69,dy,.05,0,0,180)
        edge.at('|','steel',0,y-dy*.207,0,w*.57,dy*.584,.04)
        continue
      }
      edge.at('|','steel',0,y,0,w*.67,dy,.062)
      for(const s of [-1,1]){
        edge.at('|','edge',s*w*.399,y,0,w*.23,dy,.037)
        edge.at(i===1?mark:i%3?'|':':','blue',0,y,s*.034,i===1?w*.558:w*.245,dy*.858,.017,s<0?180:0)
      }
    }
  }else if(id==='crook'){
    const hook=part(a,'Hook',h)
    course(hook,'[=+]','steel',-.116,h+.062,.429,.145,.135)
    hook.at('V','edge',-.291,h-.115,0,.129,.327,.096)
    hook.at('/','steel',-.062,h+.137,0,.158,.228,.086)
  }else if(id==='lantern'){
    const lamp=part(a,'Cage',h)
    lamp.ring('||||||||','amber',h-.115,.127,.192,.051)
    lamp.ring('[=][=]','bronze',h-.115,.169,.234,.039)
    for(const s of [-1,1])lamp.ring('||||||','brass',h-.115+s*.157,.107,.153,.059,-s*51)
    lamp.at('O','bronze',0,h+.136,0,.168,.194,.061)
  }else{
    const head=part(a,axe?'Axe':'Maul',h)
    for(let i=0;i<3;i++){
      const w=axe?.61-Math.abs(i-1)*.054:.935
      course(head,i===1?'[#'+mark+'#]':'[===]','blue',axe?.179:0,h-i*.143,w,.145,.319)
      if(axe){
        head.at('|','edge',w*.5+.184,h-i*.143,0,.076,.166,.132,0,0,20*(1-i))
        head.at('/','steel',.313,h-i*.143,.157,.102,.135,.045)
      }else for(const s of [-1,1])head.at('|','steel',s*w*.495,h-i*.143,0,.091,.154,.316)
    }
    if(axe){
      head.at('V','steel',-.246,h-.139,0,.163,.366,.139,0,0,-90)
      head.at('V','edge',.384,h-.442,0,.172,.229,.104,0,0,-19)
    }
    head.at('O','bronze',0,h-.14,.187,.29,.299,.067)
    head.at(mark,'brass',0,h-.14,.227,.186,.192,.062)
    head.ring('||||||','steel',h+.109,.084,.174,.054,-27)
  }
}

// Rotation relative to the articulated socket, never relative to the camera.
export function socketMatrix(id:string){
  const a=models.get(id)!
  // Recess the shield toward its off-hand grip, behind the leading weapon.
  return new T.Matrix4().makeTranslation(0,0,plates[id].depth-(a.category==='shield'?.228:0))
    .multiply(new T.Matrix4().makeRotationY(a.category==='helmet'?1.08:0))
    .multiply(new T.Matrix4().makeTranslation(...a.anchors[a.mount]).invert())
}
const heraldry:Partial<Record<Role,Role>>[]=[
  {},
  {edge:'linen',steel:'bone',blue:'bronze',cloth:'rust',thread:'brass'},
  {edge:'linen',steel:'bone',blue:'iron',cloth:'moss',thread:'bone'},
  {edge:'bone',steel:'ash',blue:'iron',cloth:'wine',thread:'rust'},
  {edge:'linen',steel:'brass',blue:'bronze',cloth:'hide',thread:'brass'}
]
export function livery(role:Role,team:number){return heraldry[team]?.[role]??role}
