export const weapons = {
  mace: { name: 'Watch mace', short: 'Mace', two: false, pressure: 1, stagger: 1, speed: 1.5,
    note: 'Overhead blows split fittings and armor. One full charge breaks a shield.' },
  sword: { name: 'Bridge sword', short: 'Sword', two: false, pressure: .57, stagger: .72, speed: 2.65,
    note: 'Fast returning cuts. K commits to a narrow thrust. Weak against intact gear.' },
  spear: { name: 'Gallery spear', short: 'Spear', two: true, pressure: .66, stagger: .88, speed: 1.18,
    note: 'Long, narrow thrusts miss inside the point. Step back or jump and plunge.' },
  hammer: { name: 'Sluice hammer', short: 'Hammer', two: true, pressure: 1.42, stagger: 1.32, speed: .58,
    note: 'Crushing stagger and armor damage. Slow to lift and recover. Shorter committed dash.' },
}
export const shields = {
  buckler: { name: 'Rope buckler', cost: 1.24, parry: .154, speed: 3.4, note: 'Fast guard and long parry. Low sweeps must be parried or jumped.' },
  heater: { name: 'March heater', cost: 1, parry: .115, speed: 2.2, note: 'Balanced frontal guard, including low sweeps and high thrusts.' },
  tower: { name: 'Freight pavise', cost: .77, parry: .078, speed: 1.13, note: 'Stable frontal guard. Can brace a rush. Slow feet and short parry.' },
}
export const brace = { name: 'Haft guard', cost: 1.34, parry: .093, speed: 1.83, note: 'No shield. Face blows to parry or brace. Bolts must be parried or avoided.' }
export type Weapon = keyof typeof weapons
export type Shield = keyof typeof shields
export type Item = Weapon | Shield
export const items = { ...weapons, ...shields }
export const weaponIds = Object.keys(weapons) as Weapon[]
export const shieldIds = Object.keys(shields) as Shield[]
export const recovery = { capacity: 2, apply: .86, interval: .82, ticks: 2 }
export const capacity = 12
export interface Drop { id:string; area:number; x:number; y:number }
export interface Kit {
  version: 2
  // Ownership includes ready equipment. The pack is the difference, never a second copy.
  owned: string[]
  // Presentation metadata only. Neither list grants ownership.
  layout?: (string | null)[]
  favorites?: string[]
  splitLinen?: boolean
  ready: [string | null, string | null]
  slot: 0 | 1
  shield: string | null
  ground: Drop[]
  overflow: string[]
  charges: number
  capacity: number
}
export const family = (id:string) => id.split(':')[0] as Item
export const weapon = (id:string): Weapon | undefined => Object.hasOwn(weapons,family(id)) ? family(id) as Weapon : undefined
export const shield = (id:string|null) => id && Object.hasOwn(shields,family(id)) ? family(id) as Shield : undefined
export const valid = (id:unknown): id is string => typeof id==='string' && /^[a-z]+(:[a-z0-9-]+)?$/.test(id) && Object.hasOwn(items,family(id))
export const pack = (k:Kit) => k.owned.filter(id=>!k.ready.includes(id) && id!==k.shield)
export const exists = (k:Kit,id:string) => k.owned.includes(id)||k.ground.some(d=>d.id===id)||k.overflow.includes(id)
// Fixed weapon variants trade guard strain for extra recovery seconds.
export const fittings:Record<string,{name:string; pressure:number; recovery:number}>={
  'mace:vesper':{name:'Vesper clapper',pressure:1,recovery:.085},
  'spear:river':{name:'River watch spear',pressure:.66,recovery:.075},
  'sword:vault':{name:'Gate hanger',pressure:.71,recovery:.06},
  'sword:cistern':{name:'Drain cutter',pressure:.44,recovery:-.038},
  'sword:petition':{name:'Court blade',pressure:.50,recovery:-.023},
  'sword:march':{name:'March falchion',pressure:.84,recovery:.104},
  'sword:lookout':{name:'Parapet sabre',pressure:.64,recovery:.032},
  'hammer:archive':{name:'Seal stamp',pressure:1.18,recovery:-.093},
  'hammer:crypt':{name:'Burial maul',pressure:1.62,recovery:.11},
}
export const forged:Record<string,typeof shields[Shield]>={
  'heater:gate':{...shields.heater,name:'Gate watch heater',cost:1.08,speed:1.62,note:'108% strain moving. Plant both feet for 72% strain. Slower guarded walk.'},
  'tower:warden':{...shields.tower,name:'Counterweight pavise',cost:.69,speed:.83,parry:.061},
  'heater:foundry':{...shields.heater,name:'Foundry heater',cost:.93,speed:1.82,parry:.105},
  'buckler:tender':{...shields.buckler,name:'Tender’s guard',cost:1.11,speed:3.05,parry:.138},
}
export const guardStats=(id:string)=>forged[id]??shields[shield(id)!]
export const title = (id:string) => fittings[id]?.name ?? forged[id]?.name ?? items[family(id)].name + (id.includes(':') ? ' · '+id.split(':')[1].replaceAll('-',' ') : '')
export function startKit(training=false):Kit {
  return { version:2, owned:training ? ['mace','buckler','sword','spear','hammer','heater','tower'] : ['mace','buckler'],
    ready:['mace',training?'sword':null],slot:0,shield:'buckler',ground:[],overflow:[],
    charges:recovery.capacity,capacity:recovery.capacity }
}
export function grid(k: Kit) {
  const remaining = new Set(pack(k))
  const cells = Array.from({ length: capacity }, (_, i) => {
    const id = k.layout?.[i]
    return id && remaining.delete(id) ? id : null
  })
  for (const id of remaining) cells[cells.indexOf(null)] = id
  return cells
}

export function movePiece(k: Kit, id: string, to: number) {
  const cells = grid(k)
  const from = cells.indexOf(id)
  if (from < 0 || !Number.isInteger(to) || to < 0 || to >= capacity || to === from) return false
  cells[from] = cells[to]
  cells[to] = id
  k.layout = cells
  return true
}

export function sortPack(k: Kit, by: 'type' | 'name') {
  const order: Item[] = [...weaponIds, ...shieldIds]
  const ids = grid(k).filter((id): id is string => !!id)
  ids.sort((a,b) => by === 'type'
    ? order.indexOf(family(a)) - order.indexOf(family(b))
    : title(a).localeCompare(title(b), 'en'))
  k.layout = Array.from({length:capacity}, (_,i) => ids[i] ?? null)
}

export function favorite(k: Kit, id: string) {
  if (!k.owned.includes(id)) return false
  const marks = new Set(k.favorites)
  if (!marks.delete(id)) marks.add(id)
  k.favorites = [...marks]
  return true
}

export function linenStacks(k: Kit) {
  return k.splitLinen && k.charges === 2 ? [1,1] : [k.charges]
}
export function groupLinen(k: Kit, split: boolean) {
  if (k.charges !== 2 || split === !!k.splitLinen) return false
  if (split) k.splitLinen = true
  else delete k.splitLinen
  return true
}
export function refillLinen(k: Kit, count = k.capacity) {
  const before = k.charges
  if (Number.isInteger(count) && count > 0) k.charges = Math.min(k.capacity, k.charges + count)
  return k.charges - before
}

// Retain holes and put a displaced piece in the incoming piece's former cell.
function reconcile(k: Kit, incoming?: string, displaced?: string | null) {
  if (!k.layout) return
  if (incoming) k.layout = k.layout.map(id => id === incoming ? displaced ?? null : id)
  k.layout = grid(k)
}

export function acquire(k:Kit,id:string) {
  if(!valid(id)||exists(k,id)||pack(k).length>=capacity) return false
  k.owned.push(id)
  reconcile(k)
  return true
}
export function activeWeapon(k:Kit) { return weapon(k.ready[k.slot]!)! }
export function defense(k:Kit) {
  const id=shield(k.shield)
  return weapons[activeWeapon(k)].two || !id ? brace : guardStats(k.shield!)
}
export function equip(k:Kit,id:string,slot:0|1=k.slot) {
  if(!k.owned.includes(id)) return false
  const displaced = shield(id) ? k.shield : k.ready[slot]
  if(shield(id)) k.shield=id
  else {
    const other=slot===0?1:0
    if(k.ready[other]===id) {
      k.ready[other]=k.ready[slot]
      if(!k.ready[other]) k.slot=slot
    }
    k.ready[slot]=id
  }
  reconcile(k,id,displaced)
  return true
}
export function unready(k:Kit,id:string) {
  if(pack(k).length>=capacity) return false
  if(k.shield===id) k.shield=null
  else {
    if(!k.ready.includes(id)||!k.ready[0]||!k.ready[1]) return false
    k.ready[k.ready.indexOf(id)]=null
    k.slot=k.ready[0]?0:1
  }
  reconcile(k)
  return true
}
export function removable(k:Kit,id:string) {
  return k.owned.includes(id) && (!weapon(id)||k.owned.some(v=>v!==id&&weapon(v)))
}
export function place(k:Kit,d:Drop) {
  if(!valid(d.id)||exists(k,d.id)||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!Number.isInteger(d.area)) return false
  k.ground.push(d)
  return true
}
export function discard(k:Kit,d:Drop,confirmed?:string) {
  if(k.favorites?.includes(d.id) && confirmed!==d.id) return false
  if(!removable(k,d.id)) return false
  const next:Kit={...k,ready:[...k.ready],ground:[...k.ground],owned:k.owned.filter(v=>v!==d.id)}
  if(next.shield===d.id) next.shield=null
  if(next.ready.includes(d.id)) {
    next.ready[next.ready.indexOf(d.id)]=null
    if(!next.ready[0]&&!next.ready[1]) next.ready[next.slot]=next.owned.find(weapon)!
    if(!next.ready[next.slot]) next.slot=next.slot?0:1
  }
  if(!place(next,d)) return false
  reconcile(next)
  Object.assign(k,next)
  return true
}
export function collect(k:Kit,id:string,replace?:string,confirmed?:string) {
  const found=k.ground.find(d=>d.id===id)
  if(!found||!valid(id)||k.owned.includes(id)||k.overflow.includes(id)) return false
  if(replace!==undefined) {
    if(k.favorites?.includes(replace) && confirmed!==replace) return false
    if(!pack(k).includes(replace)) return false
    k.owned[k.owned.indexOf(replace)]=id
    found.id=replace
  } else {
    if(pack(k).length>=capacity) return false
    k.owned.push(id)
    k.ground.splice(k.ground.indexOf(found),1)
  }
  reconcile(k,replace,id)
  return true
}
export function retrieve(k:Kit,id:string) {
  if(!k.overflow.includes(id)||pack(k).length>=capacity) return false
  k.overflow.splice(k.overflow.indexOf(id),1)
  k.owned.push(id)
  reconcile(k)
  return true
}
export function readKit(raw?:Partial<Omit<Kit,'version'>> & {version?:number} | null) {
  const k=startKit()
  if(raw?.version!==1 && raw?.version!==2) return k
  const legacy=raw.version===1
  if(!legacy) { k.owned=[]; k.shield=null }
  if(Array.isArray(raw.owned)) for(const id of raw.owned) if(valid(id)&&!k.owned.includes(id)) k.owned.push(id)
  if(!k.owned.some(weapon)) k.owned.unshift('mace')
  const [a,b]=Array.isArray(raw.ready)?raw.ready:[]
  const usable=(s:unknown)=>valid(s)&&k.owned.includes(s)&&weapon(s)?s:null
  k.ready=[usable(a),a!==b?usable(b):null]
  if(!k.ready[0]&&!k.ready[1]) k.ready[0]=k.owned.find(weapon)!
  k.slot=k.ready[1]&&(!k.ready[0]||raw.slot===1)?1:0
  if(valid(raw.shield)&&shield(raw.shield)&&k.owned.includes(raw.shield)) k.shield=raw.shield
  if(Number.isInteger(raw.charges)) k.charges=Math.min(k.capacity,Math.max(0,raw.charges!))
  k.overflow=pack(k).slice(capacity)
  k.owned=k.owned.filter(id=>!k.overflow.includes(id))
  if(Array.isArray(raw.overflow)) for(const id of raw.overflow) if(valid(id)&&!exists(k,id)) k.overflow.push(id)
  if(Array.isArray(raw.ground)) for(const d of raw.ground) if(d&&d.area>=0&&d.area<6) place(k,{id:d.id,area:d.area,x:d.x,y:d.y})
  if(Array.isArray(raw.layout)) {
    k.layout = raw.layout.slice(0,capacity)
    reconcile(k)
  }
  if(Array.isArray(raw.favorites)) k.favorites = [...new Set(raw.favorites.filter(id=>valid(id)&&exists(k,id)))]
  if(raw.splitLinen===true && k.charges===2) k.splitLinen=true
  return k
}
