// Coordinates in cells, measured from the upper left. Spaces never stamp ink.
export type Point = [number,number]
export interface Plate {
  id:string
  rows:string[]
  pivot:Point
  cell:number
  depth:number
  anchors:Record<string,Point>
}
export const plates:Record<string,Plate>={}
export function validate(a:Plate) {
  const width=a.rows[0]?.length
  if(!width || !a.id || !Number.isFinite(a.depth) || !Number.isFinite(a.cell) || a.cell<=0 ||
    a.rows.some(r=>r.length!==width || /[^ -~]/.test(r))) throw Error('Invalid plate '+a.id)
  for(const p of [a.pivot,...Object.values(a.anchors)])
    if(!p || p.length!==2 || !p.every(Number.isFinite) || p[0]<0 || p[0]>width || p[1]<0 || p[1]>a.rows.length)
      throw Error('Invalid anchor '+a.id)
}
export function part(id:string,cell:number,y:number,depth:number,rows:string[],anchors:Plate['anchors']={},x=rows[0].length/2) {
  if(plates[id]) throw Error('Duplicate '+id)
  const plate={id,cell,pivot:[x,y] as Point,depth,rows,anchors}
  validate(plate)
  plates[id]=plate
}
export const flip=(row:string)=>[...row].reverse().map(c=>({'/':'\\','\\':'/','(':')',')':'(','[':']',']':'[','<':'>','>':'<','{':'}','}':'{'} as Record<string,string>)[c]??c).join('')
export const pitch=.71
const head=(id:string,...rows:string[])=>part(id,.134,rows.length,.15,rows)
head('player','  _^__ ',' /M===\\','[|---->',' \\#::/ ')
head('dent','  __/  ',' /M/==\\','[|--. >',' \\#:/  ')
head('bare',' ,ww. ','( o > ',' \\_=/ ')
head('warden','  ___  ',' /###\\ ','|==+==|',' [::]  ')
head('pikeman','   ^  ','  /|\\ ',' /===\\','  [o> ')
head('bow','  __  ',' /  \\_','(  .> ',' \\x/  ')
head('lamp','  __  ',' /%%\\ ',' {oo} ','  VV  ')
head('hook',' __   ','/##\\__',' \\--->','  \\V/ ')
head('duelist',' ~~^_  ',' /===\\_','  [=>  ','   V   ')
head('armiger',' _|||_ ','/##+##\\','[=_|_=]',' \\WWW/ ')
head('march','|  ^  |','[=M=M=]',' [---> ','  \\#/  ')
head('sluice','  /\\  ',' /WW\\ ','|=()=|',' \\::/ ')
head('weight',' O  O  O ',' |\\_#_/| ','[##(O)##]',' [--+--] ','  \\|||/  ')
head('bell',' \\ | / ',' [=S=] ',' /---=>','  \\+/  ')
head('radan','~~\\__  ',' /R==\\ ','[==--->',' \\XX/  ')
head('mara','  ,ww. ',' /@ o> ','(@@ =/ ',' @ \\/  ')
head('ena','  ___  ',' /+++\\ ','| ( .> ','|  \\_/ ','/|  |\\ ')
head('tender',' _____ ','/____/\\','  ( .> ','  \\WW/ ')
part('plate',.15,5,.03,[' /===+==\\','[##\\ | /]',' \\##\\V/#/','  [=O=]  ','  /X|X\\  ',' /x | x\\ '],
  {neck:[5,0],shoulder:[4,1],off:[6,1],hip:[4.5,5],cape:[2,1]})
part('mantle',.16,0,-.05,['/=====\\','\\X\\ /X/',' \\xVx/ '])
part('robe',.16,0,0,[' /==+==\\ ','/X\\ | /X\\','|x| : |x|','|x| + |x|','(o)=O=(o)','  /|:|\\  ',' /x|:|x\\ ',' |x|:|x| ',' /x|:|x\\ ','/xx|:|xx\\',' ==   == '])
part('cape',.16,0,0,['    /XX','   /XXx','  /XXXx',' /XXXx/','/XXXxx ','/x/xx/ ','/ /x/  '],{},6)
part('arm',.14,1,0,[' /==\\','[#+#]',' \\#/ ',' [=] '],{elbow:[2.5,3.7]})
part('cuff',.135,.5,0,['[=]','|#|','(O)'],{grip:[1.5,2.5]})
part('hand',.125,.5,.05,['(O)'])
part('thigh',.136,0,0,['[##]',' \\#|',' |#|',' [=]'],{knee:[2,3.7]})
part('boot',.143,0,0,['(O)  ','|#|  ','|#|_ ','[===]'],{},1.5)
function arm(id:string,cell:number,rows:string[],grip=rows.length-1.5) {
  const x=rows[0].length/2
  const anchors:Plate['anchors']={grip:[x,grip],tip:[x,0]}
  if(['spear','split','hammer','headsman'].includes(id))anchors.support=[x,grip-2]
  part(id,cell,grip,.12,rows,anchors)
}
arm('mace',.135,['  ^  ',' /#\\ ','<#O#>',' \\#/ ','  +  ','  |  ','  |  ','  X  ','  o  '])
arm('sword',.16,['   ^   ','  /|\\  ',...Array(8).fill('  |:|  '),'  |+|  ','<==O==>','   X   ','   o   '])
arm('spear',.18,['  ^  ',' /|\\ ',' \\|/ ','  +  ',...Array(14).fill('  |  '),'  X  ','  X  ','  |  ','  v  '],19)
arm('split',.18,plates.spear.rows.map((r,i)=>i===12?'  Z  ':r),19)
arm('hammer',.16,['    _+_    ','[===|#|===]','[###|O|###]','[===|#|===]','    |+|    ','     |     ','     |     ','     X     ','     |     ','     X     ','     X     ','     o     '])
arm('knife',.14,[' ^ ','/|\\','|:|','-+-',' X ',' o '])
arm('crook',.16,['  ___ ',' / +-\\',' | | v','   |  ','   |  ','   |  ','   |  ','   X  ','   o  '])
arm('lantern',.14,['  o  ',' /+\\ ','[***]',' \\+/ ','  |  ','  X  ','  o  '])
arm('longbow',.16,[' /|  ','( |  ','( |  ','(-+->','( |  ','( |  ',' \\|  '],3.5)
arm('buckler',.146,['  ___  ',' /+==\\ ','(##O##)',' \\==+/ ','  ---  '],2.5)
arm('heater',.15,['/==+==\\','|#\\|/#|','|##O##|',' \\#|#/ ','  \\|/  ','   V   '],2.5)
arm('tower',.16,['  _+_  ',' /#|#\\ ','[==|==]','|##|##|','|==O==|','|##|##|','|##|##|','[==|==]','|__|__|'],4.5)
arm('crack',.15,['/==+  /','|# / /|','|#O\\##|',' \\/|#/ ','  \\ /  ','   V   '],2.5)
arm('shard',.15,[' /  ','[O/ ',' V  '],1.5)
arm('linen',.16,['/===\\','| + |','\\===/'])
part('warn',.22,1,.2,[' ! '])
part('pierce',.22,1,.2,['<!>'])
part('jump',.22,1,.2,['^!^'])
part('brace',.16,1,.2,['[+]'])
part('bind',.16,1,.2,['*+*'])
part('break',.16,1,.2,['>X<'])
part('wave',.14,1,.3,['^^'])

part('spark',.19,.5,.2,['*+*'])
part('dust',.18,.5,.2,['.:o:.'])
part('chips',.18,.5,.2,['/ v \\'])
part('ring',.16,.5,.2,['~( )~'])
part('arc',.16,.5,.2,[' ))'])
part('miss',.16,.5,.2,['- -'])
part('snap',.21,.5,.2,['</>'])
part('strain',.18,.5,.2,['^^^'])

// A stamped maker's mark and a cut unique to each named fitting.
function die(id:string,rows:Record<number,string>){
  const a=plates[id.split(':')[0]]
  part(id,a.cell,a.pivot[1],a.depth,a.rows.map((r,i)=>rows[i]??r),a.anchors)
}
die('mace:vesper',{1:' [=] ',2:'<+V+>',3:' [o] '})
die('spear:river',{2:' <~> ',3:'  ~  ',5:'  :  '})
die('heater:gate',{1:'|H===H|',2:'|H|O|H|'})
part('opening',.145,1,.14,['>!<'])
die('sword:vault',{2:'  |V|  ',11:'\\==O==/'})
die('sword:cistern',{0:'   /|  ',8:'  |~|  ',11:'<--+-->'})
die('sword:petition',{2:'  |P|  ',11:'o==+==o'})
die('sword:march',{1:'  /##| ',2:'  |M/  ',11:'[==O==]'})
die('sword:lookout',{0:'    ^  ',1:'   /|  ',11:'(==+==)'})
die('hammer:archive',{1:' /==|+|==\\ ',2:'[SSS|O|SSS]'})
die('hammer:crypt',{1:'<===|#|===>',2:'[XXX|+|XXX]'})
die('tower:warden',{0:'O__O__O',4:'|(=O=)|',7:'[XX|XX]'})
die('heater:foundry',{1:'|#X|X#|',2:'|==F==|'})
die('buckler:tender',{1:' /~+~\\ ',2:'(==T==)'})
export const identity=(item:string)=>plates[item]?item:item.split(':')[0]

arm('headsman',.16,['     ^  __ ','    /|_/##\\','<====O#####','   \\|  \\##/','     |  -- ','     |     ','     |     ','     X     ','     |     ','     X     ','     X     ','     o     '])

head('ferryman','  ___  ','/_____>',' (  .> ','  \\W/  ')
head('iven','   __  ',' /%%%> ','(  o > ',' \\_=/  ')
head('olan',' ___  ','/x=X\\ ','| o > ',' \\#/  ')
part('veil',.16,0,.02,[' /==+==\\ ','/|\\ + /|\\','||| : |||','| | + | |','(o)=O=(o)','  /|:|\\  ',' / |:| \\ ',' | |:| | ',' / |:| \\ ','/__|:|__\\',' ==   == '])
part('apron',.16,0,.02,[' /==+==\\ ','/X\\ | /X\\','|x| : |x|','|x| + |x|','(o)=O=(o)',' |#|=|#| ',' |#|+|#| ',' [=====] ',' /x/ \\x\\ ',' |x| |x| ',' ==   == '])

// Match the base neckline and shoulders so costume changes never move the weapon.
function surcoat(name:string,breast:string,hem:string){
  const a=plates.plate
  part('coat-'+name,a.cell,a.pivot[1],a.depth,[a.rows[0],breast,a.rows[2],a.rows[3],a.rows[4],hem],a.anchors)
}
surcoat('weight','[#O=+=O#]',' [X(O)X] ')
surcoat('bell','[==>S<==]','  \\x|x/  ')
surcoat('sluice','[#<WWW>#]',' /W\\|/W\\ ')
surcoat('march','[#| M |#]','  |+|+|  ')
surcoat('radan','[##\\R/##]',' /X/V\\X\\ ')
surcoat('bow',' \\>>+>>/ ','  /X X\\  ')
surcoat('hook',' /XX<XX\\ ',' /x/ \\x\\ ')
surcoat('lamp',' /x(+ )\\ ',' /x|+|x\\ ')
surcoat('pikeman',' |\\\\|//#|','  V x V  ')
surcoat('warden','[#|=+=|#]','  \\X+X/  ')
surcoat('armiger','[###O###]',' /##|##\\ ')
surcoat('duelist',' /X\\ /X\\ ','  /X X\\  ')
for(const [name,line] of Object.entries({
  weight:'[##/O)#/]',bell:' [=S/  ',sluice:' /W/\\ ',march:'[=M/ =]',radan:' /R/=\\ ',
  warden:' /#/#\\ ',armiger:'/#/+# \\',duelist:' /==/ _',pikeman:'  //\\ '
})){
  const a=plates[name]
  part('dent-'+name,a.cell,a.pivot[1],a.depth,a.rows.map((r,i)=>i===(name==='weight'?2:1)?line:r))
}

// Split existing rows at seams, keeping their authored cell metrics.
for(const a of Object.values(plates).filter(a=>a.id==='plate'||a.id.startsWith('coat-'))){
  part(a.id+'-chest',a.cell,5,a.depth,[...a.rows.slice(0,4),'         '],a.anchors)
  part(a.id+'-skirt',a.cell,1,.04,a.rows.slice(4))
}
part('belt',.126,.5,.08,['[==O==]',' / V \\ '],{left:[2,1],right:[5,1]})
part('pauldron',.127,1.5,.05,[' _==_ ','/####\\','[=+==]'])
part('sleeve',.14,1,0,[' [#] ',' |#| ','  #  ',' (o) '],plates.arm.anchors)
part('vambrace',.135,.5,0,['[=]','|#|',' + '],plates.cuff.anchors)
part('knuckle',.115,.5,.17,['{O}'])
part('greave',.143,0,0,['(O)','|#|',' \\#',' |='],{ankle:[1.5,3]})
part('sabatons',.143,1,.02,['|#|_ ','[===]'],{},1.5)
part('yoke',.16,0,0,plates.cape.rows.slice(0,4),{hem:[4,4]},6)
part('tails',.16,0,0,plates.cape.rows.slice(4),{},4)
part('bowDraw',.16,3.5,.12,['   /|  ','  / (  ',' /  (  ','<===+->',' \\  (  ','  \\ (  ','   \\|  '],{},4.5)
part('bowLoose',.16,3.5,.12,[' /|  ','( |  ','( |  ','(-+  ','( |  ','( |  ',' \\|  '])
part('beads',.112,.5,.15,[' (o)','  : ','  + '])
part('awl',.129,1.5,.12,[' /','o ','X '])
part('patch',.123,.5,.08,['(+)'])


part('ironStar',.16,1.5,.05,[' \\ / ','--*->',' / \\ '])
part('cross',.18,1.5,.09,['\\ | /',' >+< ','/ | \\'])
part('clang',.16,1.5,.06,[' /|','->]',' \\|'])
part('rift',.19,1.5,.05,['[ / ]',' <X> ','[ / ]'])
part('rivet',.142,.5,.05,['o+'])
part('splitOak',.165,.5,.04,['//'])
part('grit',.17,.5,.02,['%'])
part('chalk',.155,.5,.02,[':'])
part('shiver',.17,.5,.04,['+'])
part('clothHit',.15,.5,.03,['>..'])
part('rim',.175,.5,.03,['[=/'])
part('faceplate',.174,.5,.03,['#:/'])
part('haft',.155,.5,.03,['|/|'])
part('skid',.143,.5,.03,['..=/'])
part('kickDust',.14,1,.03,['.:',' /'])
part('tug',.17,.5,.03,['<o>'])
part('edgeCut',.14,.5,.01,['/'])
part('crushCut',.145,.5,.01,['+'])
part('pointCut',.138,.5,.01,['->'])
part('maulCut',.145,.5,.01,['#'])
part('dentDust',.166,1,.01,['. ^ .','-o.o-'])

part('nick',.132,1.5,.09,['   /','-->+','   \\'])
part('spike',.145,.5,.08,['--++>'])
part('drive',.144,1.5,.09,[' o / ','==*>>',' o \\ '])
part('maulBlow',.157,1.5,.08,['/ o \\','[>#<]',' ^ ^ '])
part('sealBurst',.152,1.5,.09,[' .\\|/ ','==>X<+',' ./|\\ '])
part('chipsIron',.154,.5,.03,['#/'])
part('bladeChip',.14,.5,.03,['/-'])

part('footing',.105,.52,-.04,['-----------'])
