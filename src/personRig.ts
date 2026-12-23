import * as T from 'three'
import { people,type Person } from './people'
import { Stamp,brass,salt,violet,rust } from './press'

export class PersonRig {
  readonly root=new T.Group()
  private stance=new T.Group()
  private head:Stamp
  private surfaces:Stamp[]=[]
  private gesture:Stamp
  constructor(private person:Person,worn=false,unhelmed=false){
    const colors=person==='ena'?brass:person==='radan'||person==='sava'?violet:person==='mara'?rust:salt
    const id=unhelmed?'bare':person==='branik'?'march':person==='sava'?'bell':
      person
    this.root.add(this.stance)
    this.head=new Stamp(id,colors)
    this.head.position.set(.06,1.73,.1)
    const robe=new Stamp(person==='mara'?'apron':person==='ena'?'veil':'robe',colors)
    robe.position.y=1.76
    robe.intensity=worn?.65:1
    this.gesture=new Stamp(person==='ena'?'beads':person==='mara'?'awl':'hand',brass)
    this.stance.add(robe,this.head,this.gesture)
    if(person==='mara'||person==='radan'||person==='sava'){
      const shawl=new Stamp('mantle',brass)
      shawl.position.set(0,1.74,.08)
      this.stance.add(shawl)
    }
    this.root.traverse(o=>{if(o instanceof Stamp)this.surfaces.push(o)})
    this.root.scale.y=people[person].height/2.23
  }
  weather(exposure:number,dt:number){
    const factor=1-Math.exp(-dt*(exposure>this.head.wet?1.85:.44))
    for(const o of this.surfaces)o.wet+=(exposure-o.wet)*factor
  }
  pose(time: number, priority: boolean, facing: number, braced = false, speaking = 0) {
    this.stance.rotation.z = (braced ? -.19 : -.028) + Math.sin(time * 1.4) * .018
    this.stance.position.y = braced ? -.08 : 0
    this.head.rotation.z = Math.sin(time * 1.8) * .037 + (speaking ? Math.sin(speaking * 5.1) * .022 : 0)
    const mason=this.person==='mara', sister=this.person==='ena'
    const tempo=mason?1.67:sister?.88:this.person==='tender'?1.21:1.04
    const gesture=Math.sin(time*tempo)
    const talk=speaking?Math.sin(speaking*4.2):0
    this.gesture.position.set(mason?.36:sister?.14:.32,(mason?1.14:sister?1.3:1.01)+gesture*.041+talk*.063,.19)
    this.gesture.rotation.z=mason?-.32+.28*gesture:sister?.12*gesture:.18*talk
    this.head.position.x=.06+(mason?.045:.018)*gesture
    this.head.rotation.z+=sister?-.12-.041*gesture:mason?.058*gesture:0
    this.head.intensity=priority?1.23:1
    this.root.scale.x = facing
  }

  dispose() {
    this.root.removeFromParent()
  }
}
