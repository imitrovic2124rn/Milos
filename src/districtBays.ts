import type { Group, Material } from 'three'
import { relief } from './architecture'
import type { Place } from './carving'

interface Workshop {
  staticMesh: Group
  shape: Place
  skyline: Place
  stone: Material[]
  farStone: Material[]
  soot: Material
  timber: Material
  rust: Material
  mineral: Material
  span(x:number,y:number,z:number,r:number,rise:number,leg:number,thickness:number,pointed?:boolean):void
  truss(x:number,y:number,z:number,w:number,h:number):void
  ruin(x:number,y:number,z:number):void
  lantern(x:number,y:number,z:number,power?:number):void
  lancet(x:number,y:number,z:number,h:number):void
  cloth(x:number,y:number,z:number,w:number,h:number):void
  bookcase(x:number,base:number,bays:number,rows:number,catalogue?:boolean):void
}

// Backing construction only. Use the district's material batches and lamp
// candidates. No separate scene, collision, animation clock or light pool.
export function dressDistrict(index:number, kit:Workshop) {
  const {staticMesh,shape,skyline,stone,farStone,soot,timber,rust,mineral,
    span,truss,ruin,lantern,lancet,cloth,bookcase}=kit
  type Cut=Parameters<typeof relief>[1]
  function face(key:Cut,x:number,y:number,z:number,w:number,h:number,strength=.4,angle=0){
    relief(staticMesh,key,x,y,z,w,h,strength,angle)
  }

  // Projecting plinths, a shaft with a recessed joint, and a two-course
  // impost. Keep the carving at the spring or foot, away from the fight.
  function pier(x:number,base:number,z:number,h:number,wet=false) {
    shape(stone[0],x,base+h/2,z,1.16,h,1.42)
    for(const [dy,w,t] of [[.37,1.7,.74],[.85,1.46,.22],[h-.51,1.38,.28],[h-.18,1.78,.38]])
      shape(stone[1],x,base+dy,z,w,t,1.69)
    shape(stone[4],x,base+h*.5,z+.72,.69,h-1.78,.12)
    face(wet?'scale':'ashlar',x,base+1.95,z+.81,.74,1.87,.36)
    face('wedge',x,base+h-.42,z+.87,.62,.8,.42)
    if(wet)for(let i=0;i<3;i++)shape(mineral,x,base+1.18+i*.135,z+.87,1-i*.16,.04,.06)
  }

  // A second opening set back beyond the spring. The deep reveal and
  // staggered widths let a side-on orthographic view read as a long room.
  function recess(x:number,y:number,r:number,rise:number,pointed=false) {
    shape(soot,x,y+1,-13.6,2*r+2,2*rise+7,.94)
    span(x,y+2.9,-7.8,r,rise,6,.76,pointed)
    span(x,y+2.68,-10.3,r*.76,rise*.78,6,.48,pointed)
    const w=r*.57
    for(const side of [-1,1])lancet(x+side*w,y+3.37,-11.92,Math.min(4.6,rise+.5))
    face('wedge',x,y+3.22+rise,-6.86,.89,1.08,.48)
  }

  function cell(x:number,y:number,w:number,wet=false) {
    const z=-5.88
    shape(soot,x,y+1.18,z-.9,w+1,5.3,1)
    span(x,y+2.46,z,w/2,1.16,4.4,.59)
    for(let i=-2;i<=2;i++)
      shape(rust,x+i*w*.168,y+1.51,z-.22,.105,3.3,.14)
    for(const dy of [.59,2.23]) {
      shape(timber,x,y+dy,z-.13,w,.25,.24)
      face('iron',x,y+dy,z+.03,w-.11,.19,.34)
    }
    if(wet)face('stain',x,y+.27,z+.15,w,.53,.32)
    face('flue',x,y+2.97,z-.04,1.46,.59,.46)
  }

  function desk(x:number,y:number) {
    const z=-3.46
    for(const s of [-1,1])shape(timber,x+s*1.1,y+.52,z,.24,1.04,.65)
    shape(timber,x,y+1.07,z,2.84,.23,.86)
    face('grain',x,y+1.07,z+.45,2.79,.23)
    face('ledger',x-.69,y+1.55,z+.37,1.19,.74,.45)
    face('roll',x+.54,y+1.4,z+.39,.91,.43,.58)
  }

  function cargo(x:number,y:number) {
    for(const [dx,dy] of [[-.81,0],[.81,0],[.52,1.21]]){
      const a=x+dx,b=y+dy+.61
      shape(timber,a,b,-3.86,1.59,1.21,.97)
      face('grain',a,b,-3.35,1.54,.57,.35)
      for(const s of [-1,1])shape(rust,a+s*.53,b,-3.32,.098,1.19,.09)
      face('iron',a,b-.49,-3.24,1.58,.17,.37)
    }
  }

  // The two sloping rafters meet above the tie. Only the beam face carries grain.
  function roof(x:number,y:number,z:number,w:number,h:number) {
    truss(x,y,z,w,h)
    const run=w/2,rise=Math.min(3.8,w*.34)
    const length=Math.hypot(run,rise)
    for(const s of [-1,1]){
      shape(timber,x+s*run/2,y+rise/2,z,length+.31,.51,.93,undefined,-s*Math.atan2(rise,run))
      shape(timber,x+s*run*.48,y+rise*.25,z,.26,rise*.5,.61)
      face('iron',x+s*(run-.38),y,z+.62,.83,.26,.49)
    }
    shape(timber,x,y+rise*.5,z,.4,rise+.24,.85)
    face('hub',x,y,z+.58,.52,.52,.54)
  }

  // Skyline silhouettes share a single parallax transform. Vary the
  // battlements and break the roofline without scattering lights.
  function keep(x:number,y:number,w:number) {
    skyline(farStone[0],x,y-12,-21,w,24,3)
    skyline(farStone[1],x,y-.39,-20.8,w+.65,.71,3.36)
    for(let i=0;i<5;i++){
      if(i===3&&x%2)continue
      skyline(farStone[1],x+(i-2)*w*.215,y+.36,-20.8,w*.13,.76,3.14)
    }
    for(const side of [-1,1]){
      skyline(farStone[1],x+side*w*.4,y-7.33,-19.5,.43,13.3,.55)
      skyline(farStone[0],x+side*(w*.5+3),y-14,-24,6,14,2)
    }
  }

  if(index===0){
    // Ferryman's porch, broken bridge abutments and the working crane.
    roof(5.85,5.61,-5,8.56,5.61)
    pier(10.14,-5.5,-4.25,5.62,true)
    pier(14.72,-5.5,-4.25,5.1,true)
    ruin(23.85,.75,-3.94)
    truss(43.5,8.21,-5.05,15.3,8.21)
    lantern(39.2,3.69,-3.18,7)
    // Leave the usable chains in front of a continuous dark shaft.
    shape(soot,59.38,-3.8,-13,17,23,1)
    for(const x of [52.1,64.6])pier(x,-11,-6.42,12.21,true)
    cell(47,-6.9,4.6,true)
    lancet(61.28,-2.64,-7.54,3.85)
    truss(58.7,2.56,-5.25,13.71,13.56)
    lantern(68.8,-7.77,-3.3,6.7)
    // Guard records above the cells, with the return route above the vault.
    for(const x of [84.4,90.33,98.7])lancet(x,-2.81,-6.9,2.51)
    desk(85.9,-5)
    lantern(96.7,-2.67,-3.56,6.8)
    cell(101,-11,4.75)
    for(const x of [71,87,103])cell(x,0,5)
    for(const x of [77.4,94.8,109.6])lantern(x,2.83,-3.23,6.7)
    for(const [x,y] of [[109,-9.1],[115,-5.1],[120,-3]])pier(x,y-6,-4.45,6)
    lancet(115,-1.76,-8.54,4.91)
    recess(128,0,4.24,4.27,true)
    lantern(128.84,3.6,-2.93,7.4)
    truss(149,7.78,-5.2,9.45,6.58)
    lancet(151.8,4.8,-7.43,4.22)
  }

  if(index===1){
    keep(9,9,6)
    keep(36,12,8)
    // The lock tender's shelter attaches to the bank, behind the rope.
    roof(7.38,4.33,-5.93,8.6,4.33)
    pier(20,0,-5.2,5.05,true)
    truss(25.96,5.85,-5.6,8.92,6.7)
    face('stain',26.1,.46,-4.66,3.1,.79)
    lantern(29.6,2.74,-3.23,6)
    // Mill axle beds and intake pier. The wheel faces stay clear.
    for(const x of [35.61,46.37,54.23])pier(x,-5.7,-7,6.97,true)
    cell(39,-5.15,4.41,true)
    roof(71.74,12.44,-5.68,15.39,5.44)
    for(const x of [66.2,76.84])lancet(x,10.18,-8.77,3.54)
    lantern(70.5,10.22,-3.12,7.6)
    // Tare loft above the cold store. Separate the cargo from the shield.
    roof(90.23,14.38,-6.9,18.44,6.73)
    cargo(95,10.3)
    pier(101.3,-5.5,-6.54,13.15,true)
    lantern(85.6,13.04,-3.06,7)
    for(const x of [84,96.6])cell(x,-5.5,5.6,true)
    pier(90.1,-5.5,-4.9,5.45,true)
    truss(105,-.12,-5.65,8.74,5.38)
    pier(108,-6.75,-4.92,5.05)
    recess(121,0,5.58,4.16)
    cargo(116,0)
    lantern(124.3,3.02,-3.16,7.2)
  }

  if(index===2){
    keep(8,10,6.3)
    keep(29,12,7)
    // The roof's visible tie is below the boards. Buttress the slide beam.
    truss(13,4.45,-5.21,12.4,4.45)
    for(const x of [8,17.68])pier(x,0,-6.12,4.68)
    ruin(22.66,5.3,-3.65)
    roof(26.51,4.89,-6.51,9.1,6.89)
    lancet(30.11,1.77,-7.33,3.58)
    // The catalogue chain runs through a gap in the rack.
    truss(46.9,7.11,-5.79,10.87,9.11)
    desk(40.05,-2)
    for(const x of [43.19,50.73])face('iron',x,6.92,-5.06,.91,.29)
    // Open bindery, then paired high cases around the hoist drum.
    roof(60.21,11.48,-6.37,13.71,5.58)
    desk(53.78,5.9)
    bookcase(72.86,5.9,1,4)
    lancet(69.54,9.04,-6.39,3.83)
    pier(80.78,-2,-5.71,10.47)
    face('iron',77.51,10.8,-2.91,2.46,.22,.54)
    // Alternate pools of reading light with quiet walls at the tribunal.
    for(const x of [97.77,123.98,133.19])lancet(x,8.72,-6.61,4.14)
    desk(122.63,4.7)
    truss(129.53,12.03,-6.71,9.85,7.33)
  }

  if(index===3){
    // Keep the approved pressure bays and their light selection intact.
    // The adjoining rooms gain passive details only, outside the hall.
    truss(9.1,11.64,-5.45,13.83,5.64)
    for(const x of [3.17,14.89])pier(x,-1.15,-6.72,7.15,true)
    shape(rust,16,3.89,-5.91,1,12.13,.86)
    for(const y of [1,4.8,8.6])face('iron',16,y,-5.39,1.26,.33,.5)
    cell(20,-2.3,4.47,true)
    // Lime galleries straddle a culvert. Mineral lines fade beneath
    // the open boards, clear of the inspection pin and exit hoist.
    truss(87.85,-2.92,-7.12,12.82,4.48)
    for(const x of [82.08,93.51])pier(x,-15,-6.44,7.63,true)
    lancet(86.16,-4.5,-9.14,3.3)
    lancet(91.48,-4.5,-9.14,3.3)
    lantern(92.4,-4.77,-3.43,6.7)
    face('flue',88.83,-5.51,-7.95,2.5,1.22)
    shape(soot,88.83,-5.51,-8.43,3.05,1.53,.86)
    for(const x of [98.5,102])pier(x,-14.99,-5.56,10.09,true)
    truss(104.4,1.69,-6.31,6.31,14.39)
    for(const side of [-1,1])lancet(109+side*2.26,3.28,-9.33,2.8)
    pier(113.54,0,-5.06,6.11)
    desk(111.84,0)
  }

  if(index===4){
    for(const x of [12,37,66,112,144])keep(x,11+x%5,6.7)
    // Petition tables occupy the sheltered street rather than the roof.
    desk(5.7,0)
    roof(10.02,5.57,-4.55,12.68,5.57)
    lantern(6.06,3.27,-2.83,7.1)
    pier(17.55,-2.5,-5.06,4.7)
    lantern(23.32,7.55,-3.27,6.7)
    // Loggia over a recessed customs arcade, linked to the far roofs.
    for(const x of [32.84,45.81])cell(x,-2.5,5.54)
    truss(40,6.48,-5.04,19.64,8.98)
    lantern(30.1,2.84,-3.29,6)
    lantern(48.7,3.74,-3.29,6)
    roof(58.59,13.04,-5.34,15.21,4.44)
    lantern(61,11.46,-3.2,7)
    pier(62.88,-3.2,-4.18,5.6)
    face('slab',77,-1.52,-2.67,3.1,.55,.41)
    for(const x of [68.49,73.53])face('bolt',x,-.95,-1.64,.23,.49,.55)
    // Radan's high court. Side lamps frame the duel, with the postern
    // housed separately beyond the folio and return balcony.
    recess(103.31,4.7,6.28,6.27,true)
    for(const x of [97.62,109.11]) {
      pier(x,4.7,-5.3,7.21)
      lantern(x,8.08,-3.7,8)
    }
    desk(119.1,4.7)
    truss(127.33,12.16,-5.4,9.18,7.46)
    lantern(123.57,7.98,-3.34,7)
    ruin(138.82,4.7,-3.34)
    lantern(141.1,8.4,-3.67,6)
  }

  if(index===5){
    for(const x of [4,27,58,88])keep(x,9+x%7,7.1)
    // Outer wall and the timbers supporting the ram and upper tally.
    pier(3.6,0,-4.9,6.38)
    ruin(9.1,0,-3.76)
    lantern(4.05,3.51,-3.36,7)
    truss(18.72,9.21,-6.36,9.28,9.21)
    roof(29.44,14.72,-6.08,13.44,14.72)
    desk(33.79,12.6)
    truss(57.68,8.31,-5.87,6.31,8.31)
    face('iron',30,6.83,-4.42,2.69,.28,.48)
    shape(timber,30,6.83,-4.88,6.31,.58,.84)
    // Burial niches give way to marked drains under the sealed stair.
    for(const x of [20.5,29.5])cell(x,-7.5,3.9)
    for(const x of [41.84,53.48])pier(x,-7.5,-4.77,5.74,true)
    face('flue',47.7,-5.22,-5.22,2.28,.96,.45)
    shape(soot,47.7,-5.22,-5.81,2.6,1.34,1)
    truss(46,10.58,-6.35,14.79,10.58)
    for(const x of [39.13,55.52])lancet(x,8.75,-8.88,3.75)
    lantern(46.83,9.01,-3.46,6)
    // The wheel frame has a bearing block at each end and a clear centre.
    for(const x of [62.39,77.61])pier(x,0,-7.23,5.02)
    face('iron',77.61,4.77,-6.29,1.4,.23,.43)
    ruin(85,0,-3.97)
    truss(90,5.97,-5.42,10,5.97)
    lantern(91.26,3.18,-3,7.2)
    for(const x of [99.22,106.87])lancet(x,2.87,-9.75,4.61)
    lantern(100.32,3.93,-3.28,6.8)
    cell(116,-5.3,5.1,true)
    lantern(117.21,-2.55,-3.24,6.6)
    pier(124,-5.3,-5.23,11.3,true)
    // Bell and brake share a continuous high frame with knee braces.
    truss(132.12,15.03,-7.17,13.65,6.53)
    truss(161,16.91,-6.27,12.87,8.41)
    for(const x of [157.14,163.23])pier(x,5.2,-6.72,5.5)
    lantern(170.23,15.91,-3.48,7.5)
  }

  if(index===6){
    // Uncluttered exercise silhouettes. The heavy frame marks the chain
    // lane and the winch house, while the two combat floors stay open.
    keep(23,8,5.86)
    keep(66,10,7)
    roof(8.21,5.24,-6.04,12.1,5.24)
    ruin(14.32,0,-4.41)
    recess(22,0,4.12,3.84)
    pier(27.82,0,-4.73,5.43)
    truss(40.25,8.45,-5,16.21,8.45)
    for(const x of [34.67,46.43])lancet(x,4.86,-8.43,5.63)
    for(const x of [53.29,65.13,74.32])pier(x,0,-6.57,5.58)
    cloth(53.3,5.67,-5.5,1.39,2.58)
    cloth(74.3,5.67,-5.5,1.39,2.58)
    for(const x of [58.5,69.73])lancet(x,5.16,-9.89,3.78)
    shape(stone[0],63.8,2.71,-8.56,24.1,5.95,1.36)
    roof(85.39,7.48,-5.77,16.05,7.48)
    for(const x of [80,90.4])lancet(x,3.96,-7.85,3.67)
    recess(110.2,0,7.24,5.76,true)
    for(const x of [4,28.77,33.8,54.53,73.24,82.96,94.15,102.68,116.25])
      lantern(x,3.21,-3.43,7.2)
  }
}
