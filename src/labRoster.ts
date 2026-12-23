// Development only. Capture production sockets, including the rig's own
// non-uniform scale. Glyphs remain editable relative to their original pivot.
import * as T from 'three'
import { arenaRegistry } from './arena'
import { Rig } from './rig'
import { PersonRig } from './personRig'
import { people, type Person } from './people'
import { bosses, type Boss } from './bosses'
import { Stamp, team } from './press'
import { models, livery, socketMatrix } from './spatialKit'
import type { SpatialAsset, Triple } from './spatial'

function assembly(id:string,label:string,rig:Rig|PersonRig):SpatialAsset{
  const npc=rig instanceof PersonRig
  const a:SpatialAsset={id,label,category:npc?'npc':rig.type==='player'?'body':'enemy',
    mount:'root',anchors:{root:[0,0,0]},parts:[]}
  if(npc)rig.pose(0,false,1)
  else rig.pose({time:0,dt:0,velocity:0,upward:0,grounded:true,landing:0,dodge:0,hurt:false,death:0,
    action:null,ready:false,...(rig.type==='player'?{equipped:'mace',wield:'mace',carried:'buckler',guardId:'buckler'}:{}),
    shield:rig.type==='warden'?'intact':undefined})
  rig.root.updateMatrixWorld(true)
  const copies=new Map<string,number>()
  rig.root.traverseVisible(s=>{
    if(!(s instanceof Stamp)||s.plate==='footing')return
    const piece=models.get(s.plate)
    if(!piece)throw Error(id+' missing production asset '+s.plate)
    const n=(copies.get(s.plate)??0)+1
    copies.set(s.plate,n)
    const name=s.plate+(n>1?' '+n:'')
    const transform=socketMatrix(s.plate).premultiply(s.matrixWorld)
    const bind=transform.toArray()
    for(const [key,anchor] of Object.entries(piece.anchors)){
      a.anchors[name+' '+key]=new T.Vector3(...anchor).applyMatrix4(transform).toArray() as Triple
    }
    for(const p of piece.parts)a.parts.push({...p,name:name+' / '+p.name,bind,
      glyphs:p.glyphs.map(g=>({...g,position:[...g.position],rotation:[...g.rotation],scale:[...g.scale],
        role:livery(g.role,team(s))}))})
  })
  rig.dispose()
  return a
}

export function roster(){
  const actors=[assembly('actor.player','Miloš',new Rig('player'))]
  // Drills change AI, but share the same rig and fittings.
  for(const {id,label,type,faction,captain,drill} of arenaRegistry){
    if(!drill&&!id.endsWith('-drill'))actors.push(assembly('actor.'+id,label,new Rig(type,faction,!!captain)))
  }
  actors.push(assembly('actor.radan-approach','Captain Radan · approach',new Rig('duelist','pale',false,true)))
  actors.push(assembly('actor.radan','Captain Radan',new Rig('duelist','pale',true,true)))
  for(const id of Object.keys(bosses) as Boss[]){
    const b=bosses[id]
    actors.push(assembly('actor.'+id,b.name,new Rig(b.type,b.faction,true,false,id)))
  }
  for(const id of Object.keys(people) as Person[])
    actors.push(assembly('npc.'+id,people[id].name,new PersonRig(id)))
  actors.push(assembly('npc.radan-bare','Captain Radan · unhelmed',new PersonRig('radan',true,true)))
  const assets=[...models.values()]
  return [...assets.slice(0,2),...actors,...assets.slice(2)]
}
