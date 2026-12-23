import type { Milos } from './player'

export interface Run {
  sign:string
  flag:string
  title:string
  start:string
  second:string
  finish:string
  reward?:string
  record:string
}
export const runs:Partial<Record<number,Run>>={
  2:{sign:'charter',flag:'binder-run',title:'The binder’s crossing',start:'register',second:'bindery',finish:'binding',
    record:'A courier could carry names from the relief to the stripped volumes without stepping into the occupied aisle.'},
  5:{sign:'school',flag:'tally-run',title:'Eleventh sling',start:'tally-west',second:'tally-east',finish:'highTally',reward:'mace:vesper',
    record:'The last crossing rang a hand bell from the eaves. Its clapper was hidden beneath the list of children.'},
}
export function rules(r:Run){
  return 'Optional · '+r.title+' · Climb the first '+(r.sign==='school'?'chain above the cradle':'chain east of here')+
    ', jump right to the next chain and jump right again. Land on the '+(r.sign==='school'?'high tally':'bindery')+
    ' ledge without touching down. Regrab the first chain to retry. Abandon in the journal. '+
    (r.reward?'Reward · Vesper clapper at the tally.':'Reward · Courier record in the journal.')
}

// Only a successful grip and a directional launch advance each leg.
// Retrying never moves an actor or restores a saved snapshot.
export class Crossing {
  leg:'ready'|'first'|'second'|'retry'='ready'
  constructor(readonly run:Run){}
  get hint(){
    const task={ready:'Grab the first chain',first:'Launch right · Catch the next chain',second:'Jump right onto the ledge',retry:'Missed · Grab the first chain to retry'}
    return this.run.title+' · '+task[this.leg]+' · Tab to abandon'
  }
  grabbed(id:string,from?:string){
    if(id===this.run.start)this.leg='first'
    else if(id===this.run.second&&this.leg==='first'&&from===this.run.start)this.leg='second'
    else if(this.leg!=='ready')this.leg='retry'
  }
  landed(p:Milos,deck:{x:number;y:number;w:number;h:number}){
    if(!p.b.grounded||p.health<=0||this.leg==='ready'||this.leg==='retry')return false
    if(this.leg==='second'&&p.launchedFrom===this.run.second &&
      p.b.x>=deck.x && p.b.x<=deck.x+deck.w && Math.abs(p.b.y-deck.y-deck.h)<.03)return true
    this.leg='retry'
    return false
  }
}
