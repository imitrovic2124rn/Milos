import {plates} from './plates'

// Each profile is a closed outline in hundredths of its parent plate.
// Rings are generated in model space. The original plate pivot stays fixed.
export const substances=['steel','iron','bronze','cloth','oak','hide','black','skin','linen','enamel','edge'] as const
export type Substance=typeof substances[number]
export interface Pattern {id:string;rows:string[];cols:number;scale:number}
export const patterns:Record<string,Pattern>={}
export function pattern(id:string,rows:string[],scale=1){
  const cols=Math.max(...rows.map(r=>r.length))
  if(!id||!rows.length||!Number.isFinite(scale)||!cols||rows.some(r=>/[^ -~]/.test(r))||!(scale>0)||patterns[id])throw Error('Invalid engraving '+id)
  return patterns[id]={id,rows,cols,scale}
}
export type Region={material:Substance;pattern:string;outline:number[];rise:number;depth:number;bevel:number}
export const forms:Record<string,Region[]>={}
const panel=[12,0,88,0,100,15,100,78,86,100,14,100,0,78,0,15]
const oval=[34,0,66,0,87,10,100,34,100,66,87,90,66,100,34,100,13,90,0,66,0,34,13,10]
const strip=[0,0,100,0,100,100,0,100]
const lozenge=[50,0,100,50,50,100,0,50]
export function model(id:string){
  if(!plates[id]||forms[id])throw Error('Unknown or repeated profile '+id)
  const regions:Region[]=forms[id]=[]
  return (material:Substance,pattern:string,x:number,y:number,w:number,h:number,
          outline=panel,depth=0,rise=.052,bevel=.16)=>{
    if(outline.length<6||outline.length%2||!outline.every(Number.isFinite)||!(w>0&&h>0&&rise>0&&bevel>0&&bevel<1))throw Error('Bad profile '+id)
    if(pattern&&!patterns[pattern])throw Error('Missing pattern '+pattern)
    regions.push({material,pattern,outline:outline.map((v,i)=>i%2?y+h*v*.01:x+w*v*.01),depth,rise,bevel})
  }
}
const engrave=(id:string,...rows:string[])=>pattern(id,rows)
engrave('crown',' /M\\ ','[=^=]')
engrave('cheek','|:|:>',' \\V/ ')
engrave('brow','==+=>')
engrave('watch','/T+T\\','[===]')
engrave('bars','|H|','V V')
engrave('oath',' /+\\ ','[ M ]','\\|V|/','  V  ')
engrave('guard','/===\\','[I+I]',' \\V/ ')
engrave('trim','+=O=+')
engrave('rings','o:o',':o:','o:o')
engrave('elbow','(O)')
engrave('fingers','{+}')
engrave('shell',' /+\\ ','[=#=]')
engrave('leather','x|x',' / ','x|x')
engrave('belt','x==O==x')
engrave('tasset','|X|X|','/ V \\')
engrave('fold','   /X/','  /Xx/',' /X X/','/X X/ ')
engrave('fray','/X X/','X X/ ',' /   ')
engrave('greave','/T\\','|+|','\\V/')
engrave('boot','[+__','[==]')
engrave('ridge','^','|','+','|','V')
engrave('blade','^','|',':','+','|','V','|',':','|','V')
engrave('wrap','X','X')
engrave('flange',' /^\\ ','<+O+>',' \\V/ ')
engrave('boss','/O\\','\\+/')
engrave('sun',' /+\\ ','< O >',' \\+/ ')
engrave('march','/+++\\','| I |','[=O=]','| V |',' \\|/ ')
engrave('splitRim','+//',' / ')
engrave('scar','  /',' / ','/  ')
engrave('binding','+--+')
engrave('rivet','O')
engrave('tenderSeal','T')
engrave('chain','/X\\','o+o','\\X/')
engrave('strap','[+:+]')

for(const id of ['player','warden','dent','dent-warden']){
  const f=model(id), guard=id.includes('warden'), metal=guard?'iron':'steel'
  f('black','',14,14,74,84,oval)
  f(metal,guard?'watch':'crown',5,1,90,54,guard?
    [0,20,24,0,81,0,100,16,100,100,0,87]:[0,65,14,22,43,0,67,4,91,29,100,97,0,88],.016,.077)
  f('black','',11,44,85,22,[0,0,92,6,100,50,88,100,0,92],.076,.02)
  f(guard?'bronze':'edge','brow',5,40,93,9,panel,.09,.016)
  f(metal,guard?'bars':'cheek',9,59,87,43,[0,0,100,2,82,78,58,100,21,89,4,54],.038,.078)
  f(guard?'bronze':'steel','rivet',2,41,19,36,panel,.092,.035)
  if(!guard)f('bronze','',61,49,5,9,strip,.1,.012)
  if(id.startsWith('dent'))f('black','scar',26,14,30,31,[0,0,70,17,100,97,45,70],.101,.012)
}
function suit(id:string,mark:string,metal:Substance='iron'){
  const f=model(id+'-chest')
  f('hide','rings',13,-4,76,105,panel,-.028)
  f(metal,mark,4,0,94,89,[0,19,20,0,43,10,68,0,93,16,100,46,82,92,53,100,17,93,5,58],.006,.099,.24)
  f('bronze','',30,-3,44,13,[0,0,50,30,100,0,94,62,50,100,7,62],.086,.014)
  f('edge','',53,18,5,57,lozenge,.1,.008)
  const s=model(id+'-skirt')
  s('cloth','tasset',6,-13,89,146,[16,0,84,0,100,100,51,83,0,100],.01)
  s('enamel','trim',7,78,86,14,panel,.054,.01)
}
suit('plate','oath','steel')
suit('coat-warden','guard')
model('belt')('hide','belt',-1,-3,102,72,panel,.09,.054)
model('sleeve')('iron','rings',17,0,66,113,oval)
model('pauldron')('steel','shell',-5,-4,99,110,[0,62,8,21,34,0,69,4,94,29,100,87,46,100,7,90],.03,.088,.25)
model('patch')('bronze','elbow',4,-39,91,178,oval,.04,.034)
model('vambrace')('steel','greave',-3,-2,106,106,[0,0,100,0,90,81,68,100,15,94],.012)
for(const id of ['knuckle','hand']){
 const f=model(id)
 f('hide','',-6,-38,112,185,oval)
 f('steel','fingers',-4,-25,105,150,panel,.041,.035)
}
model('thigh')('steel','chain',5,-14,89,126,[0,0,96,0,100,70,74,100,20,98,4,35])
{
 const f=model('greave')
 f('steel','greave',9,6,83,95,[0,0,100,0,91,69,79,100,24,100,10,67])
 f('steel','elbow',-3,-16,106,46,oval,.039)
}
model('sabatons')('steel','boot',0,-6,103,108,[0,0,49,0,58,32,95,48,100,87,92,100,0,100],.027)
model('footing')('black','',1,0,98,100,oval,0,.01)
model('yoke')('cloth','fold',0,-16,105,128,[40,23,80,0,100,7,82,95,0,100],-.02,.037)
model('tails')('cloth','fray',0,-30,102,140,[23,0,100,2,73,88,45,76,0,100],0,.032)
model('mantle')('enamel','trim',-5,-9,109,103,[0,0,100,0,92,58,55,100,9,61])
function handle(f:ReturnType<typeof model>,x:number,y:number,w:number,h:number){
  f('hide','wrap',x,y,w,h,strip,.014,.028)
  f('bronze','rivet',x-w*.38,y+h*.86,w*1.76,h*.28,oval,.023,.035)
}
{
 const f=model('mace')
 handle(f,42,62,16,34)
 f('steel','wrap',43,21,14,46,strip)
 f('bronze','trim',29,38,42,11,panel,.03,.033)
 f('steel','flange',1,0,98,46,[50,0,87,17,100,56,79,89,50,100,16,91,0,53,18,14],.035,.094,.27)
 f('edge','',46,3,5,20,lozenge,.125,.018)
}
{
 const f=model('mace:vesper')
 pattern('clapper',['/V\\','+o+','[=]'])
 handle(f,41,48,18,49)
 f('iron','',40,15,20,53,strip)
 f('bronze','clapper',1,0,98,43,[24,0,76,0,100,90,50,100,0,90],.03,.078)
 f('steel','rivet',33,38,34,13,oval,.09,.027)
}
function blade(id:string){
 const f=model(id), knife=id==='knife'
 const name=id.split(':')[1]
 const width=knife?41:name==='march'?41:name==='petition'?20:name==='vault'?32:26
 const bladeEdge=name==='march'?[72,0,100,9,82,61,65,100,12,100,0,22]:
    name==='lookout'?[100,0,88,20,100,100,28,100,2,32,13,13]:
    name==='cistern'?[22,0,98,6,100,89,85,100,8,100,0,8]:
    [50,0,100,10,93,100,7,100,0,10]
 const quillon=name==='vault'||name==='petition'?[0,80,15,8,84,8,100,80,89,100,50,52,12,100]:
    name==='march'||name==='lookout'?[0,0,45,43,98,21,92,72,14,98]:
    [0,0,50,17,100,0,97,95,53,77,4,100]
 if(name)pattern(id,['^','|','|',':',({vault:'V',march:'M',petition:'P',cistern:'~',lookout:'^'} as Record<string,string>)[name],'|',':','|','V'])
 f('steel',knife?'ridge':name?id:'blade',50-width/2,0,width,knife?65:83,bladeEdge,.01,.052,.21)
 if(name!=='lookout'&&name!=='march')f('edge','',50-width/2,5,width*.19,knife?58:76,[100,0,100,100,27,100,0,11],.034,.023)
 const h=knife?63:81
 f(name==='cistern'?'steel':'bronze','trim',2,h-3,96,knife?10:7,quillon,.055,.031)
 if(name==='vault'||name==='petition')for(const x of [3,82])f('bronze','rivet',x,h-3,15,7,oval,.078,.02)
 if(name==='march'||name==='lookout')f('edge','',43,12,6,64,lozenge,.064,.01)
 handle(f,41,h+3,18,knife?30:13)
}
for(const id in plates)if(id.startsWith('sword')||id==='knife')blade(id)
for(const id of Object.keys(plates).filter(id=>/^(buckler|tower|heater|crack|shard)/.test(id))){
 const f=model(id),round=id.startsWith('buckler'),tower=id.startsWith('tower'),broken=id==='shard'
 const outline=round?oval:tower?panel:broken?[0,0,100,14,38,61,49,99,2,70]:[0,0,50,6,100,0,95,55,69,89,50,100,28,86,6,53]
 f('bronze','',0,1,100,98,outline,0,.055,.12)
 const motif=round?'sun':broken?'splitRim':'march'
 if(id==='heater:gate')pattern(id,['H===H','|[+]|','H| |H',' +V+ '])
 else if(id.includes(':'))pattern(id,patterns[motif].rows.map(r=>r.replace('O',id.includes('tender')?'T':id.includes('foundry')?'F':'W')))
 f(round?'oak':'iron',patterns[id]?id:motif,7,7,86,84,outline,.05,.061,.23)
 if(round)f('bronze',id==='buckler:tender'?'tenderSeal':'rivet',34,32,32,36,oval,.109,.029)
 if(id==='crack')f('black','scar',27,0,46,81,[80,0,100,0,52,42,72,49,0,100,43,48,30,40],.116,.011)
}

// House devices are sewn into the cape as well as stamped on the chest.
engrave('iron',' /I/','/I+/','I I/','/ / ')
engrave('salt',' /S/','/~~/','S S/','/ / ')
engrave('pale',' /W/','/++/','W W/','/ / ')
engrave('lamp',' /+/','/+|/','+ +/','/ / ')
engrave('royal','/^W^\\','| + |','\\ V /')
engrave('archer',' /X\\ ','[>+>]',' \\X/ ')
engrave('toll','/~~~\\','| S |','\\~V~/')
engrave('order',' /+\\ ','| + |',' \\|/ ')
engrave('mask','[==>','\\::/')
engrave('vent','|||','\\V/')
engrave('plume','////',' ~~~')
engrave('cap',' /^\\ ','[=I=]')
engrave('bellows','[===]','| W |','\\|+|/')
engrave('arrow','/|\\',' | ',' V ')
engrave('pin','+++')
engrave('loop','OOO')
engrave('hood',' /^\\ ','/| |\\','|   |','|   |')
engrave('hoodEdge','+=+=+')
engrave('hair','@ww\\')
engrave('curl','@o','o@')
engrave('face',' o>',' - ')
engrave('robeFold','/| |\\','| : |','| + |','\\ | /','/ | \\','| : |','| | |','/ | \\','+=+=+')
engrave('apronFront','/ V \\','|X X|','| + |','|_=_|')
engrave('sleeve','/|','|:','|/','+|')
engrave('seam','x','|','x','|','x')
engrave('bead','o',':','+')
engrave('frame','+|','|+','+|','|+')
engrave('bowstring','---->')
engrave('lantern','|*|','|+|')
engrave('maul',' /=+=\\ ','[# O #]',' \\=+=/ ')
engrave('axe',' /==+','[#O#]',' |  #')
engrave('pole','|',':','|','|','/','|','|','|','+','|','|','|','/','|','|','|')
engrave('tear','/','Z','/')
engrave('point',' ^ ','/|\\','<+>',' V ')
for(const id of ['hammer','hammer:archive','hammer:crypt','headsman']){
  const f=model(id),axe=id==='headsman'
  f('oak','seam',44,23,12,76,strip)
  f('bronze','binding',37,31,26,11,panel,.04,.025)
  // Two vertical triples leave the bronze pin in the middle uncovered.
  if(id.includes(':')){
    const seal=id==='hammer:archive'?'S':'X'
    pattern(id,patterns.maul.rows.map(row=>row[0]+seal+row.slice(2,-2)+seal+row.at(-1)))
  }
  f('iron',axe?'axe':patterns[id]?id:'maul',1,2,98,axe?41:32,axe?
    [0,45,52,16,93,0,100,44,95,100,72,65,50,62]:[0,0,31,9,69,9,100,0,100,100,70,90,30,90,0,100],.051,.068)
  f('edge','',89,2,11,axe?41:32,[12,0,73,0,100,45,80,100,0,100],.097,.033)
  if(!axe)f('edge','',1,2,10,32,panel,.098,.034)
  f('bronze','rivet',39,9,21,17,oval,.117,.029)
  f('hide','wrap',42,73,16,22,strip,.04,.024)
}
pattern('reedPoint',[' ^ ','/|\\','<~>',' V '])
for(const id of ['spear','split','spear:river']){
  const f=model(id)
  f('oak','pole',40,12,20,87,strip)
  f('steel',id==='spear:river'?'reedPoint':'point',6,0,88,16,[50,0,96,64,61,100,39,100,4,64],.01,.075)
  f('bronze','pin',25,14,50,3,panel,.055,.022)
  f('hide','wrap',37,75,26,16,strip,.038,.018)
  if(id==='spear:river')f('bronze','trim',18,16,64,4,panel,.07,.024)
  if(id==='split')f('black','tear',37,48,26,11,panel,.06,.019)
}
for(const id of ['longbow','bowDraw','bowLoose']){
 const f=model(id),x=id==='bowDraw'?64:50,nock=id==='bowDraw'?5:26
 f('oak','frame',x-28,0,41,100,[0,0,37,4,100,46,100,55,37,97,0,100,64,50])
 for(const y of [0,100])f('linen','',0,0,100,100,[x-25,y,nock,50,nock+3,50,x-22,y],.02,.008)
 if(id!=='bowLoose')f('edge','bowstring',nock,48,97-nock,5,strip,.057,.012)
}
{
 const f=model('crook')
 f('oak','seam',41,18,18,80,strip)
 f('steel','boss',34,1,66,37,[0,53,9,12,63,0,100,33,80,100,57,39,33,61,23,93],.032)
 f('bronze','binding',31,29,38,9,panel,.052)
 const l=model('lantern')
 l('iron','loop',31,0,38,33,oval)
 l('bronze','lantern',8,26,84,47,panel,.033,.081)
 l('iron','pin',14,71,72,12)
 handle(l,40,74,20,22)
}
const bearings:Record<string,string>={armiger:'bellows',pikeman:'guard',lamp:'order',bow:'archer',hook:'toll',duelist:'royal',
  march:'guard',sluice:'toll',weight:'bellows',bell:'royal',radan:'royal'}
for(const [name,device] of Object.entries(bearings)){
  suit('coat-'+name,device)
  for(const id of [name,'dent-'+name]){
    if(!plates[id])continue
    const f=model(id)
    const tall=name==='pikeman'||name==='lamp',wide=name==='weight'||name==='armiger'
    if(name==='bow'||name==='lamp'){
      f('cloth','hood',1,-8,98,112,[0,42,19,5,61,0,100,35,87,64,98,100,0,92])
      f('black','',33,35,59,54,oval,.05)
      f(name==='bow'?'skin':'bronze',name==='bow'?'face':'vent',40,44,53,44,panel,.09,.025)
    }else{
      f('black','',10,16,77,83,oval)
      const shell=wide?[0,11,42,0,100,11,98,94,51,100,0,92]:tall?[0,100,27,32,50,0,82,43,100,100]:
        [0,61,18,14,48,0,85,19,100,91,21,100]
      f(wide?'iron':'steel',wide?'watch':'cap',1,wide?23:0,98,wide?37:54,shell,.027,.069)
      f('iron',wide?'vent':'mask',wide?8:17,58,wide?85:76,45,[0,0,100,0,90,74,63,100,21,77],.02,.074)
      f('bronze',wide?'trim':'brow',-3,46,107,9,panel,.083,.022)
      if(name==='duelist'||name==='radan')f('enamel','plume',-31,-11,85,39,[0,64,21,20,78,0,100,77,50,48],.082)
      if(wide||name==='bell'||name==='march')for(const x of [12,41,72]){
        f('bronze','',x,0,12,39,panel,.058,.035)
        if(name==='weight')f('bronze','rivet',x-4,-5,20,23,oval,.094)
      }
      if(name==='sluice'||name==='hook')f('bronze','boss',6,25,39,44,oval,.1)
    }
    if(id.startsWith('dent-'))f('black','scar',25,14,34,43,[0,0,77,7,100,100,31,65],.123,.013)
  }
}
for(const id of ['bare','mara','ena','iven','tender','ferryman','olan']){
  const f=model(id),veil=id==='ena',hair=id==='mara'
  f('skin','face',22,17,68,80,[0,0,78,3,91,40,100,58,85,65,75,99,18,89],.011,.065)
  if(veil){
    f('cloth','hood',-4,-4,106,129,[0,37,17,4,63,0,99,25,75,32,40,29,28,100,0,95],.05)
    f('linen','hoodEdge',22,12,67,21,panel,.11)
    f('linen','seam',14,28,21,98,panel,.11)
  }else{
    f('hide','hair',5,0,84,42,[0,100,6,21,41,0,92,15,100,74,54,51,29,91],.056)
    if(hair){
      f('hide','curl',-10,17,49,95,oval,.052)
      f('enamel','trim',2,10,72,17,panel,.094)
    }else if(id==='tender'||id==='ferryman'){
      f('oak','trim',0,4,96,35,panel,.067)
      f('bronze','',-9,34,118,7,strip,.088,.026)
      f('linen','vent',51,74,35,27,panel,.085)
    }else if(id==='iven'||id==='olan')f(id==='iven'?'cloth':'hide','cap',2,0,88,39,panel,.054)
  }
}
for(const id of ['robe','apron','veil']){
  const f=model(id),veil=id==='veil',mason=id==='apron'
  f(veil?'hide':'cloth','robeFold',6,1,88,99,[10,8,42,0,89,5,79,47,100,100,0,100,19,48])
  for(const x of [1,78]){
    f(veil?'hide':'cloth','sleeve',x,4,23,51,oval,.025)
    f('skin','',x+5,49,14,10,oval,.056,.026)
  }
  if(veil){
    f('linen','order',26,2,48,43,[0,0,100,0,75,66,50,100,21,67],.043)
    f('linen','seam',44,38,13,62,strip,.047)
  }
  if(mason)f('oak','apronFront',18,16,67,64,[11,0,85,0,100,96,36,100,0,91],.052)
  f('hide','belt',14,40,74,7,panel,.102,.022)
}
model('beads')('bronze','bead',27,0,42,100,oval)
model('awl')('steel','bead',12,0,70,100,lozenge)
model('linen')('linen','strap',1,4,98,92)
