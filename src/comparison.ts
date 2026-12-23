import { attack, stats, guardPressure } from './combat'
import { equipmentForce } from './equipment'
import { fittings, guardStats, weapon, weapons, shield, title, recovery, type Kit } from './kit'

export const techniques = {
  mace:'Watch return · Parry with Q, then J within 0.55 s.',
  sword:'Slip thrust · Evade a hit with Shift, then J within 0.55 s.',
  spear:'Set point · Hold Q for 0.35 s, then J against a closing foe.',
  hammer:'Breaker · Hold K for 0.70 s and release against shields or striped braces.',
}

const history: Record<string,string> = {
  mace:'The bell watch issued this mace to Miloš. The grip still bears the twist of bell rope.',
  sword:'Two bridge guards cut their names into the same grip.',
  spear:'The watch tied grain sacks to this shaft to lower them past the barred stairs.',
  hammer:'From the freight cage at the Tollworks. Flour dust fills the cuts in the haft.',
  buckler:'The watch knotted its straps from lengths of discarded bell rope.',
  heater:'A spare from Branik’s post. The March stamp covers an older crest.',
  tower:'The Tare Loft crew used this shield to shelter the scales on the quay.',
  'mace:vesper':'The west rigger hung a bell clapper from the high tally to call the last crossing.',
  'heater:gate':'A pin keeper left this shield between two skins of masonry on the Debt Quay.',
  'spear:river':'A ferryman’s leaf point hidden in the archive return, wrapped in a register of drowned houses.',
  'sword:vault':'The vault guard wore the edge smooth against the gate hall stones.',
  'sword:cistern':'A short blade from the lower basin, stained white at the old waterline.',
  'sword:petition':'The court patrol wore this blade among the petitioners of the city.',
  'sword:march':'The gate detail marked the pommel with the sign of the Iron March.',
  'sword:lookout':'Issued to a sentry above the broken spans of the outer galleries.',
  'hammer:archive':'The archive guard carried this past rows of sealed witness rolls.',
  'hammer:crypt':'From the burial drain. The haft smells of lamp oil and lime.',
  'tower:warden':'From the drum court. Its bronze studs match the teeth of Vuk’s wheel.',
  'heater:foundry':'A shield from the gate smith’s cache. The previous name has been filed away.',
  'buckler:tender':'The tender kept this beside the rope when the siege fires began.',
  linen:'The river surgeon’s dressing. Wayshrines replenish the pouch.',
}

export const nameOf = (id:string) => id==='linen' ? 'Linen & salve' : title(id)
export const origin = (id:string) => history[id] ?? 'A service piece from the occupied wards.'
export const role = (id:string) => id==='linen' ? 'Pouch' : weapon(id) ? 'Weapon' : 'Shield'

export function traits(id:string) {
  if(id==='mace:vesper')return 'One-handed · Connect a Watch return after parrying to clear 1 extra posture once. All recoveries +85 ms.'
  if(id==='spear:river')return 'Two-handed · Set point reaches 0.38 units farther. Same blind spot inside the tip. All recoveries +75 ms.'
  const w = weapon(id)
  if (w) return (weapons[w].two ? 'Two-handed' : 'One-handed') + ' · ' + {
    sword:'Fast light chain · Precise heavy thrust',
    spear:'Long reach · Weak in close quarters',
    hammer:'High stagger · Slow recovery',
    mace:'Strong against shields · Overhead heavy',
  }[w]
  const s = shield(id)
  return s ? guardStats(id).note : 'Apply on safe ground. Damage interrupts healing.'
}

export interface Field {
  label:string
  value:number
  unit:string
  better: -1 | 0 | 1
}

export function fields(id:string): Field[] {
  const w = weapon(id)
  if (w) {
    const a = attack('light',w)
    a.piece = id
    const m = stats(a)
    return [
      {label:'Damage', value:m.damage, unit:' HP', better:1},
      {label:'Guard pressure', value:guardPressure(a.kind,fittings[id]?.pressure ?? weapons[w].pressure), unit:' pts', better:1},
      {label:'Shield wear', value:equipmentForce(a.kind,w), unit:' pts', better:1},
      {label:'Reach', value:m.reach, unit:' u', better:0},
      {label:'Windup', value:Math.round(m.wind*1000), unit:' ms', better:-1},
      {label:'Commitment', value:Math.round((m.wind+m.active+m.recover)*1000), unit:' ms', better:-1},
      {label:'Recovery', value:Math.round(m.recover*1000), unit:' ms', better:-1},
    ]
  }
  if (shield(id)) {
    const g = guardStats(id)
    return [
      {label:'Guard strain', value:Math.round(g.cost*100), unit:'%', better:-1},
      {label:'Parry window', value:Math.round(g.parry*1000), unit:' ms', better:1},
      {label:'Guard speed', value:g.speed, unit:' u/s', better:1},
    ]
  }
  return [
    {label:'Application', value:recovery.apply, unit:' s', better:-1},
    {label:'Healing', value:recovery.ticks, unit:' HP', better:1},
    {label:'Tick interval', value:recovery.interval, unit:' s', better:-1},
  ]
}

export function compare(base:Field, candidate?:Field) {
  if (!candidate || candidate.label!==base.label || candidate.unit!==base.unit) return
  const delta = Number((candidate.value-base.value).toFixed(3))
  const score = delta*base.better
  const benefit = score>0 ? 'better' : score<0 ? 'worse' : 'neutral'
  return { delta, benefit, text:(delta>0?'+':'')+delta+(base.unit==='%'?' pp':base.unit) }
}

export function equipped(k:Kit, id:string, slot:0|1) {
  if (weapon(id)) return {label:'Weapon slot '+(slot+1), id:k.ready[slot]}
  return id==='linen' ? {label:'Pouch',id:'linen'} : {label:'Shield slot',id:k.shield}
}

export function compatibility(k:Kit, id:string) {
  const w = weapon(id)
  if (w) {
    if (!k.shield) return 'No shield equipped. Haft guard available.'
    return weapons[w].two ? 'While active, stows '+title(k.shield)+' and uses haft guard.'
      : 'While active, allows guarding with '+title(k.shield)+'.'
  }
  if (!shield(id)) return ''
  return weapons[weapon(k.ready[k.slot]!)!].two ? 'Will stay stowed until a one-handed weapon is active.'
    : 'Usable with the active weapon.'
}