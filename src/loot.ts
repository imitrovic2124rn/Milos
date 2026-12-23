import {shield,type Drop} from './kit'
import {Stamp,brass,silver} from './press'
import {plates,identity} from './plates'
export function lootModel(d:Drop){
  const id=identity(d.id),a=plates[id],s=new Stamp(id,shield(id)?brass:silver)
  const scale=Math.min(1,1.9/(a.cell*a.rows.length))
  s.scale.setScalar(scale)
  s.position.set(d.x,d.y+.09+(a.rows.length-a.pivot[1])*a.cell*scale,-.31)
  if(!shield(id))s.rotation.z=-.43
  return s
}
