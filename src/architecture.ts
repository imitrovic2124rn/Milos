import type { Object3D } from 'three'
import { model, pattern, type Substance } from './forge'
import { part, pitch } from './plates'
import { Stamp } from './press'

// One closed relief for a complete region. Coordinates of every line of type
// stay local to the stone, timber, or moving fitting that carries it.
const square=[0,0,100,0,100,100,0,100]
const chip=[0,5,56,0,98,0,100,70,95,100,2,100,0,79]
const shield=[14,0,86,0,100,14,100,72,50,100,0,72,0,14]
function cut(name:string, material:Substance, rows:string[], outline=square) {
  const id='masonry-'+name
  part(id,1,.5,0,['+'])
  pattern(id,rows)
  model(id)(material,id,0,0,100,100,outline,0,.035,.045)
  return id
}
const cuts={
  cap:cut('cap','steel',['[=]','|/|','[+]'],chip),
  seam:cut('seam','steel',['[==:_____..__/____=+]']),
  lip:cut('lip','steel',['[=___..___/_____:___=]']),
  walk:cut('walk','oak',['O==-->  ))---.  <--==O']),
  sill:cut('sill','steel',['[==:__/==]']),
  plank:cut('plank','oak',['o==> ) ==o']),
  band:cut('band','iron',['o=+=o']),
  joint:cut('joint','iron',['O==:+:==O']),
  iron:cut('stud','iron',['O :===:   +   :===: O']),
  bolt:cut('bolt','bronze',['+','O','+']),
  pier:cut('pier','steel',['[__]','|  :',' ./ ',' /  ','|_ :','  / ','[__]'],chip),
  courses:cut('courses','iron',['___|__',' _/   ','_|____',' :   /','___|__','  /  :','_|____','  . | ']),
  ashlar:cut('ashlar','steel',[' _    .     /__  : ','   ,      ./      ',' .     _ /      ..'],chip),
  slab:cut('slab','steel',[' .:__     .     _   ','       _..        , ','_   .        ..__   '],chip),
  wedge:cut('wedge','steel',[' :..  ',' /   .',' .  .:','  <>  '],[0,0,100,0,86,100,14,100]),
  ledger:cut('ledger','oak',['__   ___    _ __ ','[+] / / |:|[o]| |','[ ]/ /  |:|[ ]| |','[_]_/   |_|[_]|_|']),
  flue:cut('flue','black',['[=::======::=]','| || || || || |','| || || || || |','[=::======::=]']),
  brick:cut('brick','iron',['___|______|___/___|___','___.___|_____/__|_____','___|______|_______|___','_______|________|_____']),
  scale:cut('scale','steel',['|  i',';  |',' , :',' . ;',' .  ','  . ','   ,','  . '],chip),
  stain:cut('stain','steel',['|:  .  /   |  i ..',';   .:/    ,  |  :',' .  /_    .   :   ','~~-==..__--=~..--=']),
  grain:cut('grain','oak',['o -:----   ((  .. --== o',' .-===>>>-._  _.-    .  ','o  --.    -----   ---  o']),
  splinter:cut('splinter','hide',['=- ._   ..--.. /','_..   -->>>- /  ','-  . --    /    '],[0,0,100,0,80,100,0,100]),
  reed:cut('reed','cloth',[' / |/',' Y / ','/| v ',' |/ ,',' Y / ',' |/  '], [0,23,76,0,100,5,64,85,18,100]),
  spines:cut('spines','hide',[' _  __ _  _   __  _','|:|[==]||[:| |--]|:|','|.|[  ]||[ | |  ]| |','|:|[__]||[_| |__]|:|']),
  roll:cut('roll','linen',['(o) )____(o)',' __(@) )__ '],chip),
  index:cut('index','oak',['[___] [___] [___]','| o | | o | | o |','[___] [___] [___]','| o | | o | | o |']),
  wave:cut('wave','steel',['~~--.  ~==~   .--  ~~~']),
  shutters:cut('shutters','bronze',[' _/|_ ','[| | |]','[|*| |]','[| | |]',' ----- '],shield),
  hand:cut('hand','bronze',['  iI:  ',' :|||i ','< |||| ',' (___) ','  ===  '],shield),
  lampSeal:cut('lamp','bronze',['  (o)  ',' /===\\ ',' | * | ',' |___| ','  ---  '],shield),
  hub:cut('hub','bronze',['  /+\\  ',' / # \\ ','+==O==+',' \\ # / ','  \\+/  '],[30,0,70,0,100,30,100,70,70,100,30,100,0,70,0,30]),
  grip:cut('grip','bronze',['[=+=]'],chip),
  spindle:cut('spindle','bronze',['|','|',':']),
  strap:cut('strap','bronze',['o===o'],chip),
  studFace:cut('pin','bronze',[' + ','(O)',' + '],[29,0,71,0,100,29,100,71,71,100,29,100,0,71,0,29]),
  lock:cut('lock','bronze',['[=]',' O ',' | ',' V '],shield),
  rim:cut('rim','bronze',['---'],chip),
  linkFace:cut('link','bronze',['=','|','='],chip),
  fault:cut('fault','bronze',['//',' /','/ '],chip),
  leaf:cut('leaf','linen',['===','-+-','___'],chip),
  shade:cut('shade','black',[' '],[0,50,17,10,82,10,100,50,82,90,17,90]),
}
export function relief(parent:Object3D, key:keyof typeof cuts,x:number,y:number,z:number,w:number,h:number,strength=.5,angle=0){
  // A thin jamb and a broad block can share the same stone, but fitting
  // a horizontal course to a jamb crushes the type into vertical noise.
  if (key==='ashlar' && h>w) key='pier'
  if (key==='brick' && h>w*.72) key='courses'
  if (key==='iron' && w<2.35) key=w<1.24?'band':'joint'
  if (w<2 && (key==='seam'||key==='lip'||key==='walk')) key=key==='walk'?'plank':'sill'
  const mark=new Stamp(cuts[key])
  mark.scale.set(w/pitch,h,1)
  mark.position.set(x,y,z)
  mark.rotation.z=angle
  mark.intensity=strength
  parent.add(mark)
  return mark
}
export function edging(parent:Object3D,x:number,y:number,z:number,width:number,wood:boolean){
  const n=Math.ceil(width/3.6), run=width/n
  for(let i=0;i<n;i++){
    const key=wood?'walk':i%3===1?'seam':'lip'
    relief(parent,key,x+(i+.5)*run,y-.104,z,run-.009,.2,wood?.86:.84)
  }
  if(!wood&&width>1)for(const offset of [.162,width-.162])
    relief(parent,'cap',x+offset,y-.199,z+.05,.32,.39,.72)
  if(wood&&width>1)for(const offset of [.117,width-.117])
    relief(parent,'bolt',x+offset,y-.213,z+.048,.2,.4,.81)
}
