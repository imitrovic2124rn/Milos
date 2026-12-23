import { bossIds, intro } from './bosses'
import { acquire, readKit, startKit, type Kit } from './kit'
import { areas } from './campaign'
import type { Ending } from './chronicle'
import { decodeEncounters, encounterIds, testimonyKey, type Encounters } from './encounters'
import { warningFlag } from './towerState'
import { practices, type Practice } from './tutorial'

export const saveKey = 'vesper-campaign'
export const keyFor = (area: number, id: string) => area + ':' + id
export const pins = {
  passage:'[||] Closed passage', path:'[?] Unexplored route', danger:'[!] Dangerous encounter',
  item:'[+] Item left behind', note:'[*] Point of interest'
}
export type Pin = keyof typeof pins
export function annotate(save:Progress,room:string,type:Pin){
  if(!save.rooms.includes(room)||!Object.hasOwn(pins,type))return false
  const marks=save.annotations[room]??[]
  if(marks.includes(type)){
    marks.splice(marks.indexOf(type),1)
    if(!marks.length)delete save.annotations[room]
  }else save.annotations[room]=[...marks,type]
  return true
}
export interface Progress {
  annotations:Record<string,Pin[]>
  version: 3
  kit: Kit
  area: number
  anchor: string
  folios: number[]
  flags: string[]
  rooms: string[]
  checkpoints: string[]
  witnessed: string[]
  encounters: Encounters
  tutorial: Practice[]
  ending: Ending | null
}

export const fresh = (): Progress => ({
  version: 3, annotations:{}, kit: startKit(), area: 0, anchor: areas[0].checkpoints[0].id, folios: [], flags: [], rooms: [],
  checkpoints: [], witnessed: [], encounters: {}, tutorial: [], ending: null,
})

const knownFlags = new Set(areas.flatMap((area, i) => [
  ...area.gates.map(gate => keyFor(i, gate.id)),
  ...area.fixtures.filter(fixture => fixture.flag && !fixture.flag.startsWith('~')).map(fixture => keyFor(i, fixture.flag!)),
  ...area.fixtures.filter(fixture => fixture.kind === 'salve').map(fixture => keyFor(i, fixture.id)),
  ...area.fixtures.flatMap(fixture => (fixture.followups ?? []).flatMap(branch => branch.flag ? [keyFor(i, branch.flag)] : [])),
  ...area.fixtures.flatMap(fixture => (fixture.evidenceOptions ?? []).map(option => keyFor(i, option.flag))),
  ...(area.puzzles ?? []).map(puzzle => keyFor(i, puzzle.result)),
  ...area.enemies.flatMap((enemy, index) => enemy.captain ? [keyFor(i, 'captain-' + index)] : []),
  ...area.enemies.flatMap(enemy => enemy.wake ? [keyFor(i, enemy.wake)] : []),
]).concat('1:sluice-echo','5:weight-echo','2:binder-run','5:tally-run','1:quay-fell','2:seal-light','2:seal-hand','5:passage-shut','5:passage-set','5:drum-start',warningFlag, bossIds.map(intro)))
const knownRooms = new Set(areas.flatMap((area, i) => area.rooms.map(room => keyFor(i, room.id))))
const knownCheckpoints = new Set(areas.flatMap((area, i) => area.checkpoints.map(cp => keyFor(i, cp.id))))
const knownEvidence = new Set(areas.flatMap((area, i) => area.fixtures.filter(f => f.kind === 'npc' || f.kind === 'inscription')
  .map(f => keyFor(i, f.id))).concat(encounterIds.filter(id => id !== 'radan-approach').map(testimonyKey)))
const strings = (value: unknown, allowed: Set<string>) =>
  Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string' && allowed.has(x)))] : []

export function decode(raw: string | null): Progress | null {
  if (!raw) return null
  let value: (Omit<Partial<Progress>, 'version'> & { version?: number }) | null
  try { value = JSON.parse(raw) } catch { return null }
  if (!value || value.version !== 1 && value.version !== 2 && value.version !== 3) return null
  const all = Array.isArray(value.folios) ? value.folios : []
  const folios: number[] = []
  for (let i = 0; i < areas.length && all.includes(i); i++) folios.push(i)
  const area = typeof value.area === 'number' && Number.isInteger(value.area)
    ? Math.max(0, Math.min(value.area, folios.length, areas.length - 1)) : 0
  const map = areas[area]
  const flags = strings(value.flags, knownFlags).filter(flag => Number(flag.split(':')[0]) <= folios.length)
  // Existing saves already beyond the freight cage must not be locked on its far side.
  if (!value.kit && (folios.includes(1) || area === 1 && value.anchor === 'store') && !flags.includes('1:captain-4'))
    flags.push('1:captain-4')
  if(flags.includes('5:passage-open') && flags.includes('5:passage-shut')) flags.splice(flags.indexOf('5:passage-shut'),1)
  if((flags.includes('5:passage-open')||flags.includes('5:passage-shut'))&&!flags.includes('5:passage-set')) flags.push('5:passage-set')
  if(value.kit?.version!==2&&area===5&&(['head','bell'].includes(value.anchor??'')||folios.includes(5)||flags.includes('5:bell-hoist'))&&!flags.includes('5:captain-4')) flags.push('5:captain-4')
  const anchor = (value.anchor === 'east' && area < folios.length) || map.checkpoints.some(checkpoint =>
    checkpoint.id === value?.anchor && (!checkpoint.needs || flags.includes(keyFor(area, checkpoint.needs))))
    ? value.anchor! : map.checkpoints[0].id
  const ending = folios.length === areas.length && flags.includes(keyFor(5, 'flood-stopped')) &&
    (value.ending === 'open' || value.ending === 'restored') ? value.ending : null
  const encounters = decodeEncounters(value.encounters, folios.length)
  if (value.version === 1 && !encounters['radan-court'] && flags.includes('4:captain-2')) encounters['radan-court'] = { outcome: 'fallen', damage: {} }
  if (value.version === 1 && !encounters.branik && flags.includes('0:courtyard')) encounters.branik = { outcome: 'fallen', damage: {} }
  if (value.version === 1 && !encounters['radan-approach'] && folios.includes(0)) encounters['radan-approach'] = { outcome: 'released', damage: {} }
  const kit = readKit(value.kit)
  settleArchiveDrops(kit,flags)
  if (!value.kit) {
    if (encounters.branik && encounters.branik.outcome !== 'fight' || flags.includes('0:courtyard')) acquire(kit, 'heater')
    if (flags.includes('1:captain-4')) acquire(kit, 'hammer')
  }
  const rooms = strings(value.rooms, knownRooms)
  const annotations:Progress['annotations']={}
  for(const room of rooms){
    const marks=strings(value.annotations?.[room],new Set(Object.keys(pins))) as Pin[]
    if(marks.length)annotations[room]=marks
  }
  return {
    version: 3, annotations, kit, area, anchor, folios, flags, encounters,
    tutorial: Array.isArray(value.tutorial) ? practices.filter(practice => value!.tutorial!.includes(practice)) : [],
    rooms, checkpoints: strings(value.checkpoints, knownCheckpoints),
    witnessed: strings(value.witnessed, knownEvidence), ending,
  }
}

export function load(storage: Pick<Storage, 'getItem'>) {
  try {
    const raw = storage.getItem(saveKey)
    return { progress: decode(raw), previous: raw !== null }
  } catch { return { progress: null, previous: false } }
}

export const remember = <T>(values: T[], value: T) => {
  if (values.includes(value)) return false
  values.push(value)
  return true
}

export function canEnd(save: Progress) {
  return areas.every((_, index) => save.folios.includes(index)) && save.flags.includes(keyFor(5, 'flood-stopped'))
}

export function settleArchiveDrops(kit:Kit, flags:readonly string[]) {
  // Retired shelves can hold dropped instances in older saves. Keep the
  // same ownership and prefer the nearest clear surface in the same bay.
  const archive = areas[2]
  const surfaces = [...archive.floors,...(archive.bridges??[]).filter(b=>b.flag.startsWith('!')?
      !flags.includes('2:'+b.flag.slice(1)):flags.includes('2:'+b.flag)).map(b=>b.solid)]
  const retired = flags.includes('2:stack-fallen')
    ? archive.bridges?.find(b => b.flag === '!stack-fallen')?.solid : undefined
  let moved=false
  for (const d of kit.ground) if (d.area === 2) {
    // A drop on the folding bay falls. A nearer shelf overhead cannot catch it.
    const falling = retired && Math.abs(retired.y+retired.h-d.y)<.03 &&
      d.x>=retired.x && d.x<=retired.x+retired.w
    const clear = surfaces.filter(s => s.kind !== 'wall' && d.x >= s.x && d.x <= s.x+s.w)
      .map(s => s.y+s.h)
      .filter(y => !falling || y <= d.y+.03)
      .filter(y => !archive.floors.some(s => !s.oneWay && d.x+.32>s.x && d.x-.32<s.x+s.w &&
        s.y < y+1.45 && s.y+s.h > y+.01))
      .sort((a,b) => Math.abs(a-d.y)-Math.abs(b-d.y))
    if (clear.length && Math.abs(clear[0]-d.y)>.03) { d.y=clear[0]; moved=true }
  }
  return moved
}
