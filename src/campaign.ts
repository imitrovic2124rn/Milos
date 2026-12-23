import { bosses, type Boss } from './bosses'
import type { Item } from './kit'
import { bell, enemySpawns, gate, lever, salve, stones, wayshrine, zone, rooms, type Stone } from './level'
import type { Person } from './people'
import type { EncounterId, EvidenceOption } from './encounters'

export type Archetype = 'warden' | 'spear' | 'bow' | 'hook' | 'lamp' | 'duelist' | 'armiger'
export type Faction = 'iron' | 'salt' | 'lamp' | 'pale'
export type Duty = 'toll' | 'brace' | 'winch'
export interface Spawn {
  duty?: Duty
  loot?:string
  contest?:string
  type: Archetype
  x: number
  y: number
  min: number
  max: number
  name?: string
  boss?: Boss
  captain?: 'mid' | 'final'
  encounter?: EncounterId
  wake?: string
  wakeAt?: number
  faction?: Faction
  practice?: 'passive' | 'drill'
  cadence?: number
  drill?: import('./combat').Move
  specials?: boolean
  posts?: number[]
  drop?: { edge: number; toX: number; fromY: number; toY: number }
}
export interface Point { x: number; y: number }
export interface Checkpoint extends Point { id: string; name: string; needs?: string }
export interface Room { id: string; name: string; from: number; shelter: number; gallery?: { to: number; low: number; high: number } }
export interface Knowledge { folio?: number; evidence?: string; flag?: string }
export interface Followup {
  requires: Knowledge[]
  flag?: string
  text: string
  later?: string
  journal?: string
}
export interface Fixture extends Point {
  id: string
  cache?: string
  seam?: boolean
  item?: Item
  kind: 'gear' | 'inscription' | 'npc' | 'folio' | 'control' | 'clamp' | 'salve' | 'exit' | 'choice' | 'station'
  label: string
  text?: string
  later?: string
  clue?: string
  used?: string
  flag?: string
  needs?: string[]
  blocked?: string
  puzzle?: string
  groupClear?: number[]
  strong?: boolean
  person?: Person
  witness?: EncounterId
  discovery?: Knowledge[]
  hideAfter?: string
  soundAt?: Point
  followups?: Followup[]
  evidenceOptions?: EvidenceOption[]
  road?: { next: boolean; arrival: 'east' | 'west' }
}
export interface Gate { id: string; solid: Stone; style: 'iron' | 'cracked' | 'wood' }
export interface Lift { id: string; x: number; w: number; bottom: number; top: number; power: string; upper: string }
export interface Water { x: number; w: number; high: number; low: number; release: string }
export interface WetFloor extends Point { w: number; after?: string }
export interface HangingLoad extends Point { flag: string; start: number; width: number }
export interface Puzzle { id: string; steps: string[]; result: string; reset: string; complete: string }
export interface Area {
  name: string
  faction: Faction
  landmark: string
  objective: string
  width: number
  bottom: number
  top: number
  chains?:import('./level').TraversalChain[]
  floors: Stone[]
  rooms: Room[]
  checkpoints: Checkpoint[]
  fixtures: Fixture[]
  gates: Gate[]
  lifts?: Lift[]
  water?: Water[]
  wet?: WetFloor[]
  loads?: HangingLoad[]
  bridges?: { flag: string; solid: Stone }[]
  puzzles?: Puzzle[]
  enemies: Spawn[]
}

const floor = (x: number, w: number, y: number, h = 1.2): Stone => ({ x, y: y - h, w, h })
const step = (x: number, w: number, y: number): Stone => ({ ...floor(x, w, y, .85), kind: 'step' })
const beam = (x: number, w: number, y: number, oneWay = false): Stone => ({ ...floor(x, w, y, .45), kind: 'beam', oneWay })
const wall = (x: number, y: number, w: number, h: number): Stone => ({ x, y, w, h, kind: 'wall' })
const limits = (width: number, y: number, top: number) => [wall(-3, y, 1, top - y + 4), wall(width, y, 2, top - y + 4)]
const cp = (id: string, name: string, x: number, y: number): Checkpoint => ({ id, name, x, y })
const room = (id: string, name: string, from: number, shelter: number): Room => ({ id, name, from, shelter })
const gallery = (id: string, name: string, from: number, to: number, low: number, high: number): Room =>
  ({ ...room(id, name, from, 2), gallery: { to, low, high } })
const f = (id: string, kind: Fixture['kind'], label: string, x: number, y: number, options: Partial<Fixture> = {}): Fixture =>
  ({ id, kind, label, x, y, ...options })
const hatch = (id: string, x: number, y: number, h: number, style: Gate['style'] = 'iron'): Gate =>
  ({ id, solid: wall(x, y, .9, h), style })
const foe = (type: Archetype, x: number, y: number, min: number, max: number): Spawn => ({ type, x, y, min, max })
const landing = (x: number, y: number) => f('next', 'exit', 'Take the road onward', x, y)
const back = (x: number, y: number) => f('back', 'exit', 'Return to the previous district', x, y)

export const areas: Area[] = [
  {
    name: 'The Drowned Approach', faction: 'iron', landmark: 'The first flood-bell, over the drowned roofs',
    objective: 'Reach the gate hall and look for Vara’s trail.', width: 155, bottom: -15, top: 12, floors: stones,
    rooms: [...rooms.map((name, i) => room(['bridge', 'shaft', 'gatehall'][i], name, [0, 55, 77][i], i)),
      gallery('watch-gallery', 'The Watch Gallery', 77, 100.5, -7.5, -3.5)],
    checkpoints: [cp('landing', 'Bridgehead', 2.5, 0), { id: 'shrine', name: 'Wayshrine at the chain foot', ...wayshrine },
      { ...cp('gateWalk', 'Gate hall stair', 124.8, 0), needs: 'courtyard' }],
    fixtures: [
      f('ferryman', 'npc', 'Speak with the ferryman', 6, 0, { person: 'ferryman', text: 'Ferryman: The March says it brought order. It burned the river steps because one boy cut a toll rope. Vara went down the chain shaft. She left something for a knight who could read.', later: 'Ferryman: The old bell still stands. I can see it from every roof left above water.' }),
      f('fieldKit', 'inscription', 'Read the river surgeon’s tag', 9.6, 0, {
        text: 'Two dressings per watch. Stand still and press H to bind a wound. One blow can spoil the dressing. The wayshrines keep fresh linen. I opens your kit. R changes ready weapons.',
        clue: 'H binds wounds on safe ground. Checkpoints replenish dressings. I opens equipment and R swaps ready weapons.' }),
      f('bridgeSword', 'gear', 'Take the bridge sword', 28.23, .75, {item:'sword', text: 'A levy blade under the broken lintel. The names of two bridge guards share its grip.'}),
      f('watchSpear', 'gear', 'Take the gallery spear', 90.6, -5.8, {item:'spear', text: 'The watch lashed grain sacks to this shaft to lower them past the barred stairs.'}),
      f('beamNote', 'inscription', 'Read the barricade tally', 33.4, 0, {
        text: 'Lower the stone only when the red pennant is clear. The crane catch can be reached from the west. Men below the pennant have nowhere to stand.',
        clue: 'The courtyard hoist drops onto the marked crossing. Strike the catch from the west and stay clear of the red pennants.',
      }),
      f('beamCatch', 'clamp', 'Strike the barricade hoist catch', 36.2, 0, { flag: 'approach-load' }),
      f('salve', 'salve', 'Take the alcove salve', salve.x, salve.y),
      f('rail', 'inscription', 'Read the shaft tally', 62, -6.75, { text: 'Twelve houses below the red line. The count was scratched into the chain tally before the water rose.', clue: 'The shaft tally lists twelve houses in the flood basin.' }),
      f('watchGallery', 'inscription', 'Read the upper watch ledger', 95, -4.85, { text: 'Branik holds the lower gate. His shield can be broken. Stand aside when he braces to run. The upper watch carried grain down the service chains. When the doors below were barred, their wives climbed after them.', clue: 'The old watch gallery links the lower hall to the upper masonry ledges.' }),
      f('gate', 'control', 'Raise the courtyard gate', lever.x, lever.y, { flag: 'courtyard', groupClear: [1, 2], blocked: 'The gate detail still holds the hall.' }),
      f('bridgeRadan', 'npc', 'Speak with Captain Radan', 126.6, 0, {
        person: 'radan', flag: 'radan-challenge', hideAfter: 'radan-challenge', needs: ['courtyard'],
        text: 'Radan: Vara left a leaf on this walk. The court wants it back before the March puts its own seal on it. If you mean to take it, meet me on the higher stones.\n\nMiloš: The seal is the first thing I mean to look at.',
      }),
      f('folio', 'folio', 'Read the postdated notice', bell.x - 4, bell.y, { needs: ['courtyard'], groupClear: [4],
        blocked: 'Radan claims the upper walk. Meet him at the stair beyond the gate lever.' }),
      landing(152, 1.2),
    ],
    gates: [{ id: 'courtyard', solid: gate, style: 'iron' }], enemies: [{ ...enemySpawns[0], specials: false }, enemySpawns[1],
      { ...enemySpawns[2], name: bosses.march.name, boss: 'march', encounter: 'branik' }, foe('spear', 49, 0, 39, 53),
      { ...foe('duelist', 135, .6, 130.7, 137.85), name: 'Captain Radan', encounter: 'radan-approach', wake: 'radan-challenge' },
      {...foe('warden', 92.6, -11, 90.3, 97),loot:'sword:vault'}],
    loads: [{ flag: 'approach-load', x: 43.5, y: 0, start: 6.1, width: 6.4 }],
    wet: [{ x: 3.3, y: 0, w: 5.8 }, { x: 33, y: 0, w: 8 }],
  },
  {
    name: 'The Tollworks', faction: 'salt', landmark: 'The split mill wheel and hanging freight cage',
    objective: 'Divert the millstream, cross the freight galleries, and find Vara’s account of the tolls.',
    width: 130, bottom: -12, top: 16,
    floors: [
      ...limits(130, -12, 16), floor(-2, 31, 0, 3), floor(31.5, 17.5, 0), floor(49, 12, -2.4),
      beam(49, 4.5, .41, true), beam(57.6, 3.4, .41, true),
      floor(63, 20, 7, 1.3), beam(72, 10, 3.9, true), floor(79, 24, -5.5, 2),
      step(102, 5, -3.5), step(106, 6, -1.7), floor(111, 20, 0, 2),
      floor(87, 6, 2.5, .7), step(75, 4.4, 8.6), beam(79.5, 7, 10.3, true),
      beam(92.9, 7, -1.5, true), beam(77, 4.5, 1.8, true), beam(74, 6.5, 5.45, true),
      beam(85.9, 10.6, 10.3, true), beam(94, 8, 7.65, true), beam(94, 8, 5.1, true),
    ],
    rooms: [room('quay', 'Debt Quay', 0, 0), room('mill', 'Twin Sluices', 32, 1),
      room('freight', 'Freight Galleries', 62, 1), room('warehouse', 'The Undercroft', 82, 2),
      gallery('hoist-loft', 'The Tare Loft', 81, 102, 5.5, 12.1)],
    checkpoints: [cp('quay', 'Quay stones', 3, 0), cp('mill', 'Mill keeper’s step', 43, 0), cp('store', 'Warehouse threshold', 82, -5.5)],
    fixtures: [
      back(0, 0),
      f('quayClutch','control','Wind back the toll grille',19.1,0,{flag:'quay-latch',used:'The dog seats. The grille will stay up.'}),
      f('quayBack','control','Pin the toll grille open',26.7,0,{flag:'quay-latch'}),
      f('tollRule','inscription','Read the tender’s safety notice',12,0,{
        text:'The tollman lets the grate down at the second bollard. Ring the bell, then wind the west handle while his back is turned. Or climb the chain and jump east. The pin on the far bank holds it open. The pin keeper hid his shield under a double cut. Look for two scratches and a scrap of cloth stirring against the wall. Press E there.',
        clue:'Toll grille · The chain clears the grille. Brass handles release it from either bank. A double cut and a moving rag mark a hollow. Use E to search.'}),
      f('tareShield', 'gear', 'Take the freight pavise', 87.7, 10.3, {item:'tower', text: 'A loading shield. The factor paid to plate the grain scales while the quay went hungry.'}),
      f('tareLoft', 'inscription', 'Read the tare weights', 91.2, 10.3, { text: 'Six sacks credited at the east scale. Five delivered below. The short weight is charged to the baker.', clue: 'The freight loft opens onto the east warehouse steps above the lower guard.' }),
      f('pilot', 'npc', 'Speak with Iven, the lock tender', 9, 0, {
        person: 'iven',
        text: 'Iven: The League bought the mill at siege prices. My neighbors buy back their own flour by the handful. Heard you’re after Vara. She made me copy the debt roll before the factor burned the feeding clauses.',
        later: 'Iven: When the freight cage leaves, use the hand rope to call it home.',
        followups: [{ requires: [{ flag: 'captain-4' }, { folio: 1 }], text: 'Iven: Those notches on the hammer are sack weights. My sister tied those sacks. They hung our bread under the cage and called it ballast. The three cuts on the undercroft crank still mark the common overflow.', journal: 'Iven identified the parish sacks used as counterweights and confirmed the three cuts on the public overflow.' },
          { requires: [{ folio: 1 }], text: 'Iven: That three-cut mark in the debt roll was on the common sluice. The League filed it smooth, but the three cuts still show on the undercroft crank.', journal: 'Iven identifies the three-cut mark as the old public overflow.' }],
        evidenceOptions: [{ id: 'west-grain', label: 'Give Branik’s countersign', requires: [{ evidence: '0:testimony-branik' }], flag: 'quay-gantry',
          response: 'Iven: The grain goes west. So the old shieldman kept his word this time. I have the hoist key here. Take the upper freight walk past the toll guard.',
          journal: 'Iven recognized Branik’s countersign and lowered the upper freight walk past the Debt Quay toll guard.' }],
      }),
      f('tollBell', 'control', 'Pull the quay bell rope', 15, 0, { soundAt: { x: 27.2, y: 0 } }),
      f('saltPocket','inscription','Probe the double cut',28.1,0,{cache:'heater:gate',seam:true,
        text:'The rag lifts in a draft. A shield slides out on worn runners. A line inside the rim reads, “Feet still when the gate falls.”',
        later:'An empty recess. The keeper’s boot marks are worn deep in the stone.',
        clue:'Double cuts · A stirring strip beside paired scratches means there is space behind the wall. The quay keeper left a planted guard here.'}),
      f('millRest','inscription','Watch the water at the mill step',41.05,0,{
        text:'The water below looks still until a husk drifts by. Then another. The mill has gone on grinding through the night.',
        clue:'From the mill step, the dry side walks are visible above the hammer channel.'}),
      f('channels', 'inscription', 'Read the sluice diagram', 34, 0, {
        text: 'The west channel turns the freight wheel. The east channel feeds the low store. Shut the east intake first, then divert the head of water west. Vesna guards the cage. When she lifts the hammer, get off the channel floor. The side walks are dry.',
        clue: 'Twin Sluices · Shut the east intake, then feed the freight wheel to the west.' }),
      f('east', 'control', 'Shut the east intake', 38, 0, { puzzle: 'mill' }),
      f('west', 'control', 'Feed the west wheel', 47, 0, { puzzle: 'mill' }),
      f('liftLow', 'control', 'Send or call the freight cage', 57.2, -2.4, { flag: '~cage-up', needs: ['mill-routed'], groupClear: [4], blocked: 'Route the wheel and defeat Vesna below the west sluice.' }),
      f('liftHigh', 'control', 'Send or call the freight cage', 64, 7, { flag: '~cage-up', needs: ['mill-routed'], groupClear: [4], blocked: 'Route the wheel and defeat Vesna below the west sluice.' }),
      f('cargo', 'inscription', 'Read the cargo board', 83, 10.3, {
        text: 'Five sacks for the soldiers. Two for the factor. The market women’s marks have been crossed out.',
        clue: 'The cargo board records grain diverted from the public market.' }),
      f('riggersSalve', 'salve', 'Take the riggers’ salve', 85, 10.3),
      f('lock', 'clamp', 'Break the cracked warehouse stop with a strike', 92, -5.5, { flag: 'warehouse-stop' }),
      f('folio', 'folio', 'Read the signed debt roll', 98, -5.5, { needs: ['mill-routed', 'warehouse-stop'], groupClear: [4], blocked: 'Clear the sluice guard and the warehouse stop.' }),
      f('publicCrank', 'control', 'Raise the public overflow walk', 84, -5.5, {
        flag: 'public-walk', needs: ['mill-routed'], discovery: [{ folio: 1 }],
      }),
      f('shortcut', 'control', 'Hoist the tide grille', 113.5, 0, { flag: 'tide-grille', needs: ['mill-routed'] }),
      landing(127, 0),
    ],
    chains:[{id:'quay-return',x:22,bottom:.04,top:3.65,throughBoards:true}],
    gates: [hatch('quay-latch',24.5,0,2.82),hatch('warehouse-stop', 92, -5.5, 2.7, 'cracked'), hatch('tide-grille', 112, 5, 3)],
    lifts: [{ id: 'freight', x: 57, w: 5.8, bottom: -2.4, top: 7, power: 'mill-routed', upper: 'cage-up' }],
    bridges: [{ flag: 'tide-grille', solid: beam(82, 29.5, .05, true) },
      { flag: 'public-walk', solid: beam(81, 19, -2.85, true) },
      { flag: 'quay-gantry', solid: beam(11, 4.8, 1.45, true) },
      { flag: 'quay-gantry', solid: beam(14, 15, 3.05, true) }],
    water: [{ x: 79, w: 25, high: -1.7, low: -6.5, release: 'mill-routed' }],
    wet: [{ x: 8, y: 0, w: 8 }, { x: 80, y: -5.5, w: 12, after: 'mill-routed' }],
    puzzles: [{ id: 'mill', steps: ['east', 'west'], result: 'mill-routed', reset: 'The sluice springs back. Shut the east intake before admitting water west.', complete: 'The west wheel turns. The lower store drains.' }],
    enemies: [{...foe('hook', 23, 0, 16, 28),duty:'toll'}, { ...foe('bow', 74.5, 7, 70, 81), posts: [71.8, 74.15] },
      foe('hook', 100, -5.5, 94, 102), foe('hook', 67, 7, 63, 72),
      { ...foe('armiger', 55, -2.4, 49.2, 60.5), name: bosses.sluice.name, captain: 'mid', boss: 'sluice' }],
  },
  {
    name: 'The Veiled Cloister', faction: 'lamp', landmark: 'The root-grown cloister and its shuttered archive',
    objective: 'Find the seal relief in Catalogue Hall and open the reading room. Sister Ena keeps the archive.',
    width: 136, bottom: -9, top: 15,
    floors: [
      ...limits(136, -9, 15), floor(-2, 24, 0, 2), beam(7, 12, 4.8, true),
      { ...floor(6, 1, .76, .76), traversal: 'vault' },
      { ...beam(12, 1.6, 1.71), traversal: 'slide' },
      beam(15, 6, 2.45, true), beam(22, 9, 5.3, true),
      floor(22, 60, -2, 3), floor(34, 6, .4, 2.4),
      beam(52, 4.5, 5.9, true), beam(64.5, 11.4, 5.9, true),
      beam(67, 4.5, 3.25, true),
      beam(79.2, 3, 5.9, true), beam(83, 10, 8.65, true),
      floor(82, 5, .4, 5.4), floor(87, 5, 2.5, 7.5), floor(92, 45, 4.7, 9.7),
    ],
    chains: [
      { id:'register', x:44.5, bottom:-1.92, top:3.2 },
      { id:'bindery', x:49.7, bottom:2.6, top:7.55 },
    ],
    lifts: [{ id:'book-cradle', x:75.9, w:3.3, bottom:-2, top:5.9, power:'books-up', upper:'books-up' }],
    rooms: [room('roof', 'Pilgrims’ Roof', 0, 0), room('garth', 'The Root Garth', 25, 1),
      room('catalogue', 'Catalogue Hall', 38, 2), room('stacks', 'The Great Stacks', 53, 2),
      room('cradle', 'The Book Hoist', 74, 2), room('reading', 'The Shuttered Archive', 90, 2),
      gallery('bindery','The Stripped Bindery',52,64.5,4,11), gallery('bone-gallery', 'The Bone Gallery', 64.5, 81, 3.3, 8.7)],
    checkpoints: [cp('roof', 'Pilgrim entrance', 3, 0), cp('garth', 'Garth well', 36, .4), cp('archive', 'Reading stairs', 80, -2)],
    fixtures: [
      back(0, 0),
      f('garthFire','control','Light the shelter hearth',35,.4,{flag:'garth-fire',used:'The hearth catches. Rest at the wayshrine for linen.'}),
      f('garthRest','inscription','Sit by the garth hearth',35,.4,{discovery:[{flag:'garth-fire'}],
        text:'The stone keeps the warmth. Somewhere in the stacks a page turns. For a moment Miloš lets the chain of his sword belt rest on the floor.'}),
      f('garthRegister','inscription','Lift the draught strip',38.5,.4,{seam:true,
        text:'A second copy, folded behind the catalogue drawers. Ena has been making space for the living beside the names of the dead. A pencilled arrow points to the scored shelf under the hammer walk.',
        clue:'Ena hid a register in the garth. Another draught strip hangs below the gallery. Release the split brace to reach it.'}),
      f('riverRack','inscription','Follow the drag marks under the shelf',68.15,-2,{
        discovery:[{flag:'stack-fallen'}],cache:'spear:river',seam:true,
        text:'The cracked boards have slid clear of an old ferry rack. Beneath them lies a spear. Its binding is a page of household names.',
        later:'The empty rack still carries the ferry numbers.',clue:'The river watch used household registers to bind its spear shafts.'}),
      f('binding', 'inscription', 'Examine the cut bindings', 54, 5.9, {
        text: 'Six strips of vellum, cut from the spines. Beneath the soldiers’ numbers the old household names are still legible. Someone copied them in reverse.',
        clue: 'Six names survived on the backs of the burial records. Look along the Bone Gallery beyond the folding walk.' }),
      f('walk', 'control', 'Lower the bindery walk', 55.95, 5.9, { flag:'catalogue-walk', used:'The oak walk seats in its sockets across the stacks.' }),
      f('stackPin','control','Release the split gallery brace',62.35,-2,{flag:'stack-fallen',used:'The split bay folds. The west return drops into place.'}),
      f('stackRule','inscription','Inspect the scored timber',57,-2,{
        text:'Strike a raised censer, drawn bow or raised work hammer with a heavy blow while >!< shows to break the preparation. The oak below the gallery is split through. A hammer on the striped sill will bring the bay down. The release pin west of the beam does the same. The return steps will fall open.',
        clue:'The split bay · Draw the hammer onto the striped sill or release the west pin. The floor stays clear.'}),
      f('bookWinch', 'control', 'Reverse the book hoist', 77.55, -2, { flag:'~books-up' }),
      f('bookReturn', 'control', 'Reverse the book hoist', 77.55, 5.9, { flag:'~books-up' }),
      f('posternReturn', 'control', 'Lift the archive postern', 110.9, 4.7, { flag:'archive-postern' }),
      f('boneGallery', 'inscription', 'Read the burial inventory', 71, 5.9, { text: 'Each niche was paid for by a household. Six have been cleared for the order’s soldiers. The displaced names were entered on the back.', clue: 'The bone gallery leads around the lower reading stair to the upper archive approach.' }),
      f('rule', 'inscription', 'Read the first rule of the archive', 11, 4.8, { text: 'An account stands when someone living can answer for it. A seal proves custody. It cannot prove the words within.', clue: 'The older archive rule calls for a living witness.' }),
      f('archivist', 'npc', 'Speak with Sister Ena', 29, -2, {
        person: 'ena',
        followups:[
          {requires:[{flag:'archive-shelter'}],text:'Ena: Olan keeps one copy upstairs. The second stays here by the well. A shelf can be sealed. A whole household is harder to silence.',journal:'The shelter keeps a second register for Olan.'},
          {requires:[{evidence:'transfer'}],text:'Ena: I have laid the transfer order by the lamp. Nera can read it herself when she comes.',journal:'Ena put a copy of the transfer order on the garth table.'}
        ],
        text: 'Ena: Vara’s papers will start another war. I keep these shelves because they keep people from burning one another’s houses. If you mean to read, open the shutters. I will not have another sealed hearing.',
        later: 'Ena: The names in the margin are witnesses. I knew three. Tell their accounts together, where no one can choose which to keep.' }),
      f('charter', 'inscription', 'Read the seal relief', 42, -2, {
        text: 'A hand held to a shutter casts no shadow in darkness. In the final carving the keeper inspects a signed copy by lamplight.',
        clue: 'Seal relief · A shadow needs daylight. The keeper will only inspect a witnessed copy. Look for the matching bronze devices above the catches.' }),
      f('shutters', 'control', 'Raise the reading shutters', 49, -2, { puzzle: 'archive' }),
      f('cloisterBell', 'control', 'Pull the cloister bell rope', 32.3, -2, { soundAt: { x: 52, y: -2 } }),
      f('hand', 'control', 'Press the Witness hand seal', 60, -2, { puzzle: 'archive' }),
      f('lampSeal', 'control', 'Press the Keeper’s lamp seal', 74, -2, { puzzle: 'archive' }),
      f('folio', 'folio', 'Read the closed-gate testimony', 99, 4.7, { needs: ['archive-open'] }),
      f('enaArchive', 'npc', 'Ask Ena about Vara’s margins', 102.5, 4.7, { needs: ['archive-open'],
        person: 'ena',
        text: 'Ena: That little hook in the margin is a water stair. Vara marked it beside the steward’s name. Take the chapel road beneath the city. Someone there kept the order that the witnesses were never allowed to see.',
        later: 'Ena: The stair below the archive leads to the keeper’s chapel.', clue: 'Ena identified Vara’s margin mark as the water stair to the keeper’s chapel.',
        followups: [
          { requires: [{ flag: '3:olan-free' }], flag: 'archive-shelter', text: 'Ena: Olan is here. Nera’s brother. I left a lamp in the reading loft; he can keep the names himself now.', later: 'Ena: Olan is keeping the names in the loft.', journal: 'The archive reading loft is open. Olan is recording the names of the transferred prisoners.' },
          { requires: [{ evidence: 'transfer' }], text: 'Ena: Nera asked after her brother Olan until her last day here. That transfer order is his. Search the dry chapel after the basin is drained.', journal: 'The transfer order puts Olan in the keeper’s chapel below the pressure basin.' },
        ],
      }),
      f('transfer', 'inscription', 'Read the folded transfer order', 113.5, 4.7, {
        discovery: [{ folio: 2 }],
        text: 'Olan, brother to Nera of the lower stairs. Transfer to the keeper’s chapel. His name is crossed out in the return column, but nobody signed for his release.',
        clue: 'Olan’s transfer order · Look for Nera’s brother in the keeper’s chapel after draining the Lower Cisterns.',
      }),
      f('olanLoft', 'npc', 'Visit Olan in the reading loft', 123.1, 7.12, {
        person: 'olan', discovery: [{ flag: 'archive-shelter' }], text: 'Olan: I know four names the clerk left off. Sister Ena gave me the whole table to write them out.', later: 'Olan: I’ll leave room for the names I never learned.',
      }),
      f('chapelRoad', 'exit', 'Take the dry stair to the keeper’s chapel', 129, 4.7, {
        discovery: [{ flag: '3:olan-free' }, { folio: 3 }], road: { next: true, arrival: 'east' },
      }),
      f('shortcut', 'control', 'Lift the archive postern', 107.3, 4.7, { flag: 'archive-postern' }),
      f('shelf', 'inscription', 'Read Vara’s shelf mark', 90, 8.65, { text: 'Ena, the truth will outlive us if enough hands can hold it. Keep my name off the copy. Keep their names on it.', clue: 'Vara asked Ena to preserve the witness names and omit her own.' }),
      landing(133, 4.7),
    ],
    gates: [hatch('archive-open', 96, 4.7, 11.8, 'wood'), hatch('archive-postern', 109, 4.7, 6, 'iron')],
    bridges: [{flag:'!stack-fallen',solid:beam(64,4.5,.65,true)},
      {flag:'stack-fallen',solid:beam(60.8,6.6,.65,true)}, { flag:'catalogue-walk', solid:beam(56.5, 8, 5.9, true) }, { flag: 'archive-shelter', solid: beam(117, 12, 7.12, true) }],
    wet: [{ x: 26, y: -2, w: 6.4 }],
    puzzles: [{ id: 'archive', steps: ['shutters', 'hand', 'lampSeal'], result: 'archive-open', reset: 'The seal weights rise again. Study the relief at the west end of Catalogue Hall.', complete: 'The keeper’s catch drops. The reading room opens.' }],
    enemies: [foe('lamp', 54, -2, 51, 58), foe('spear', 71.4, -2, 69, 72.2), foe('lamp', 117, 4.7, 115, 120), {...foe('armiger', 66.5, -2, 63, 68),duty:'brace',loot:'hammer:archive'}],
  },
  {
    name: 'The Lower Cisterns', faction: 'iron', landmark: 'The pressure column under the drowned city',
    objective: 'Follow the marked pressure pipes and make the abandoned service stair safe.',
    width: 115, bottom: -24, top: 12,
    floors: [
      ...limits(115, -24, 12), floor(-2, 20, 6, 2), step(18, 5, 3.5), beam(20, 9, .9), beam(27, 10, -2.3),
      step(35, 5, -4.9), beam(37, 8, -7.5, true), floor(42, 31, -10, 2),
      beam(42.8, 9.2, -4.7, true), beam(52, 11, -7.5, true), floor(71, 20, -15, 2),
      step(86, 6, -12.7), step(90, 6, -10.1), step(94, 6, -7.5), step(98, 6, -4.9), step(102, 2.1, -2.4),
      beam(72.5, 5, -12.45, true),
      floor(106, 10, 0, 2.4), beam(76, 9, -9.6, true), floor(90.4, 15.6, -15, 1.9), beam(96.6, 7.5, -12.7, true),
      beam(78, 5, -7.4, true), beam(85, 9.5, -7.4, true),
    ],
    rooms: [room('landing', 'Vent Tower', 0, 1), room('pipes', 'Pressure Walk', 30, 2),
      room('basin', 'The Lowest Waterline', 68, 2), room('order', 'Gatekeepers’ Chapel', 98, 2),
      gallery('lime-walk', 'The Lime Walk', 77, 94.5, -8, -5)],
    checkpoints: [cp('vent', 'Vent tower sill', 3, 6), cp('pressure', 'Pressure walk', 46, -10), cp('chapel', 'Silent chapel', 109, 0)],
    fixtures: [
      back(0, 6),
      f('rope', 'inscription', 'Read the drowned stair marker', 24, .9, { text: 'At the second bell, leave by the lower stair. Beyond this post, keep to the hand rope. Someone has cut it at shoulder height.', clue: 'The evacuation marker directs families along a rope that was cut.' }),
      f('diagram', 'inscription', 'Trace the relief pipes', 43, -10, {
        text: 'The crown of the column vents air. The low bronze wheel opens the relief pipe. The stone channel takes water away. Vent first, relieve second, drain last or the weighted catches spring shut.',
        clue: 'Pressure walk · Open the high air vent, ease the bronze relief wheel, then pull the drain.' }),
      f('vent', 'control', 'Open the high air vent', 48, -4.7, { puzzle: 'pressure' }),
      f('chapelMark', 'inscription', 'Read the witness’s pipe marks', 45.3, -10, {
        discovery: [{ folio: 2 }],
        text: 'The fork drawn in Nera’s testimony is scratched beside the upper vent. The second line follows the bronze relief wheel. Her last mark crosses the drain chain.',
        clue: 'Nera’s marks repeat the safe sequence · upper vent, bronze wheel, drain chain. The same fork identifies her inspection pin on the first ledge beyond the drained gate.',
      }),
      f('relief', 'control', 'Ease the bronze relief wheel', 57, -7.5, { puzzle: 'pressure' }),
      f('drain', 'control', 'Pull the low drain chain', 65, -10, { puzzle: 'pressure' }),
      f('inspectionPin', 'control', 'Withdraw Nera’s marked inspection pin', 74.8, -12.45, {
        discovery: [{ evidence: 'chapelMark' }], needs: ['pressure-off'], flag: 'inspection-walk',
        used: 'The pin slides free. The inspection walk settles above the basin.',
      }),
      f('limeWalk', 'salve', 'Take the line keeper’s salve', 89.5, -7.4),
      f('winchRadan', 'npc', 'Ask Captain Radan about the winch', 98.1, -15, {
        person: 'radan', discovery: [{ flag: 'pressure-off' }], flag: 'radan-holds',
        hideAfter: 'cistern-hoist',
        text: 'Radan: I followed the pipes to see what Vara meant to leave under them. This brake takes two. I’ll hold the ratchet. Climb to the red handle and pull the keeper pin.\n\nMiloš: Keep it set until the cage catches.',
        later: 'Radan: I have the ratchet. Pull the keeper pin from the cage landing.',
      }),
      f('keeperPin', 'control', 'Pull the hoist pin while Radan holds the ratchet', 101.45, -12.7, {
        discovery: [{ flag: 'radan-holds' }], flag: 'cistern-hoist',
        used: 'The cage catches. Radan releases the ratchet.',
      }),
      f('safety', 'control', 'Release the maintenance hoist', 103.5, -2.4, { flag: 'cistern-hoist', needs: ['pressure-off'] }),
      f('hoistHigh', 'control', 'Send or call the maintenance hoist', 103.07, -2.4, { flag: '~maintenance-up', needs: ['cistern-hoist'], blocked: 'The keeper pin still holds the cage.' }),
      f('hoistLow', 'control', 'Send or call the maintenance hoist', 104.94, -12.7, { flag: '~maintenance-up', needs: ['cistern-hoist'], blocked: 'The keeper pin still holds the cage. Check the nearby ratchet or the upper release.' }),
      f('memorial', 'inscription', 'Read the names on the chapel wall', 101.2, -4.9, { text: 'Six children, three names. The rest of the wall has been left blank for kin who never came.', clue: 'The gatekeepers used the chapel as an uncompleted memorial.' }),
      f('folio', 'folio', 'Read the signed flood order', 109.8, 0, { needs: ['pressure-off'] }),
      f('olanChapel', 'npc', 'Speak to Olan at the chapel', 107.1, 0, {
        person: 'olan', discovery: [{ evidence: '2:transfer' }, { flag: 'pressure-off' }], hideAfter: 'olan-free',
        flag: 'olan-free', text: 'Olan: They said Nera never spoke. You have her name on paper. I can take the stairs now the water is down. Tell Sister Ena I’ll wait at the archive.',
      }),
      f('archiveRoad', 'exit', 'Climb Olan’s dry stair to the archive', 111.25, 0, {
        discovery: [{ flag: 'olan-free' }, { folio: 3 }], road: { next: false, arrival: 'east' },
      }),
      landing(113, 0),
    ],
    gates: [hatch('pressure-off', 69, -10, 6)],
    bridges: [{ flag: 'inspection-walk', solid: beam(83.8, 7.5, -9.6, true) }],
    lifts: [{ id: 'maintenance', x: 104.1, w: 1.88, bottom: -12.7, top: -2.4, power: 'cistern-hoist', upper: 'maintenance-up' }],
    water: [{ x: 71, w: 24, high: -9, low: -16, release: 'pressure-off' }],
    puzzles: [{ id: 'pressure', steps: ['vent', 'relief', 'drain'], result: 'pressure-off', reset: 'Pressure kicks the catches shut. Follow the pipes from the high vent down.', complete: 'Air leaves the column. The basin begins to empty.' }],
    enemies: [foe('spear', 58, -10, 51, 63), {...foe('warden', 79, -15, 75, 83),loot:'sword:cistern'}, foe('armiger', 86, -15, 82, 90)],
  },
  {
    name: 'The City of Claimants', faction: 'pale', landmark: 'The broken statue above the court bridge',
    objective: 'Reach the court balcony and confront Captain Radan over the claimant’s sealed letter.',
    width: 147, bottom: -11, top: 19,
    floors: [
      ...limits(147, -11, 19), floor(-2, 23, 0, 3), step(16, 5, 2.2), beam(20, 10, 4.4, true), beam(32, 11, 6.9, true),
      floor(24, 29, -2.5, 3), step(51, 7, -.2), beam(56, 9, 2.4, true), beam(66, 9, 5.1, true),
      // The mason's staging returns from the statue to the existing roof walk.
      beam(68, 6, -.55, true), beam(71, 5.5, 2.25, true),
      floor(55, 27, -3.2, 4), step(79, 7, -.6), step(85, 7, 2), floor(90, 26, 4.7, 2),
      beam(41, 10, 8.6), floor(52, 15, 8.6), beam(67, 8, 8.6), beam(75, 10, 8.6),
      beam(86, 7, 7.5, true), floor(116, 32, 4.7, 3), beam(125, 11, 9.2, true),
      beam(29, 10.5, .15, true), beam(41, 10, .15, true), beam(34, 7.3, 2.65, true),
      // Stagger the return west of the lower rack to clear both head lines.
      beam(30.4, 3.1, 4.05, true),
    ],
    rooms: [room('street', 'Petitioners’ Street', 0, 0), room('roof', 'The Hanging Houses', 29, 0), room('yard', 'The Statuary Yard', 67, 1), room('court', 'Restoration Court', 90, 2),
      gallery('house-loggia', 'The Tax Loggia', 30, 51, 0, 4.4)],
    checkpoints: [cp('street', 'Petitioners’ arch', 3, 0), cp('yard', 'Statuary recess', 76, -3.2), cp('court', 'Court balcony', 118, 4.7),
      { ...cp('courtSteps', 'Court antechamber', 91.3, 4.7), needs: 'court-bridge' }],
    fixtures: [
      back(0, 0),
      f('taxLoggia', 'inscription', 'Read the sealed household register', 45, .15, { text: 'Petitioners downstairs. Household arms admitted to the gallery. No rent is to be waived for houses lost below the waterline.', clue: 'The covered tax loggia runs above the street patrol and returns to the lower roof stair.' }),
      f('mara', 'npc', 'Speak with Mara, the mason', 9, 0, {
        person: 'mara',
        text: 'Mara: The claimant wants every house to fly the old colors. Mine is under the river. Radan took the clerk who could tell him why. Go by the roof walk. From the far side you can lower a bridge. If you pass the petitions, look for the masons’ footwalk survey.',
        later: 'Mara: The men in the balconies still have dry cellars. I wonder what they think we lost. The roof builders drew a footwalk for families going uphill. Find their survey where the petitions lie.',
        followups: [{ requires: [{ evidence: 'masonsSurvey' }], flag: 'mara-span', text: 'Mara: These are the peg marks we need. I can lower the scaffold from my lane. We’ll leave it for the families, without any colors on it.', later: 'Mara: The footwalk is open. The first family crossed without asking a soldier.', journal: 'Mara has lowered the masons’ scaffold. The footwalk joins the street stair to the far roofs.' }],
      }),
      f('rooftop', 'inscription', 'Read the closed petitions', 59, 8.6, { text: 'The hearing is adjourned until each petitioner can provide a living father or husband to attest his household.', clue: 'The restoration court excludes survivors whose households were broken by the flood.' }),
      f('masonsSalve', 'salve', 'Take the rooftop salve', 71, 8.6),
      f('masonsSurvey', 'inscription', 'Read the masons’ footwalk survey', 62.6, 8.6, {
        text: 'A landing above the stair, seven pegs under the east beam. The clerk’s refusal is nailed over the footwalk drawing. “No passage without a household badge.”',
        clue: 'Take the rooftop footwalk survey to Mara. Its peg marks show where her scaffold can be lowered.',
      }),
      f('counter', 'clamp', 'Strike the scored bridge counterweight', 85.2, 2, { flag: 'court-bridge', strong: true }),
      f('counterClue', 'inscription', 'Read the torn bridge bond', 81, -.6, { text: 'The court bridge cannot fall while the corroded weight is hooked. A light tap will glance off. Brace and bring the mace down from above.', clue: 'Statuary yard · A heavy strike releases the scored bridge counterweight.' }),
      f('captain', 'npc', 'Hear Captain Radan’s challenge', 93, 4.7, {
        person: 'radan', hideAfter: 'radan-court-challenge',
        text: 'Radan: I watched courts keep this realm together while soldiers like us broke its bones. Give me the leaf. The claimant will restore the oaths, Miloš. You owe him the chance.',
        later: 'Miloš: An oath cannot restore a house under water.',
        evidenceOptions: [{ id: 'sealed-order', label: 'Lay down the signed flood order', requires: [{ folio: 3 }], flag: 'court-parley', standDown: 'radan-court',
          response: 'Miloš: The steward ordered three strokes and held the notices. My name is in the watchbook. Yours is on the receipt.\n\nRadan: Keep your name in it, then. Take my packet. If you give it to the streets, you’ll answer for what they do with it.',
          journal: 'Miloš confronted Radan with the signed flood order and his own entry in the watchbook. Radan stood aside and left the claimant’s packet on the court balcony.' }],
      }),
      f('folio', 'folio', 'Read the claimant’s private instruction', 121, 4.7, { groupClear: [2], needs: ['court-bridge'], blocked: 'Radan still guards the claimant’s instruction.' }),
      f('shortcut', 'control', 'Open the court service postern', 125, 4.7, { flag: 'court-postern' }),
      landing(144, 4.7),
    ],
    gates: [hatch('court-bridge', 94.5, 4.7, 6, 'iron'), hatch('court-postern', 128, 4.7, 5, 'wood')],
    bridges: [{ flag: 'court-bridge', solid: beam(85, 6, 4.7, true) }, { flag: 'court-postern', solid: beam(101, 17, 8, true) },
      { flag: 'mara-span', solid: beam(21.3, 12.1, 2.16, true) }],
    enemies: [{...foe('duelist', 38, -2.5, 31, 48),loot:'sword:petition'}, foe('duelist', 72, -3.2, 63, 77),
      { ...foe('duelist', 105, 4.7, 96, 114), name: 'Captain Radan', captain: 'mid', encounter: 'radan-court',
        wake: 'radan-court-challenge', wakeAt: 97.3 },
      { ...foe('bow', 47.5, .15, 36.5, 50.6), posts: [43, 50], drop: { edge: 41, toX: 40.25, fromY: .15, toY: -2.5 } }],
  },
  {
    name: 'The Siege of the Black Bell', faction: 'pale', landmark: 'The bell Miloš rang during the Great Drowning',
    objective: 'Cross the gate, galleries or catacombs. Free the Black Bell’s counterweight and stop the flood.',
    width: 174, bottom: -10, top: 21,
    floors: [
      ...limits(174, -10, 21), floor(-2,15,0), beam(13,4,0,true),floor(17,15,0),beam(32,4,0,true),
      floor(36,16,0),beam(52,5,0,true),floor(57,39,0,2),
      floor(12,46,-7.5,2),wall(11,-8,1,7),wall(58,-8,1,7),
      beam(19,6,-5.4,true),beam(25,5,-4.6,true),step(40,4,-6.5),
      beam(14,3.2,6.2,true),beam(20.3,3.7,6.2,true),beam(27.5,9,7.5,true),beam(40,8,7,true),beam(52,9,6,true),
      beam(43,4,9.7,true),beam(54.85,5.85,8.65,true),step(22,1,.78),step(45,1,.73),
      beam(76,4,2.72,true),
      beam(31,4,12.6,true),beam(47,4,-3.45,true),
      floor(96, 14, -3, 2), beam(118, 12, 6, true), floor(121, 24, 8.5, 2.3),
      beam(132.5, 3, 11.31, true), beam(145.3, 3.2, 11.31, true),
      floor(144, 31, 8.5, 2), step(157, 8, 10.7), beam(166, 7, 13.1, true),
      floor(108, 19, -5.3, 2.7), step(120, 5, -2.7), step(123, 6, 0), beam(126, 8, 2.8, true),
      beam(97.6, 7.2, 1.62, true), beam(106.1, 4, .35, true),
    ],
    chains: [
      {id:'tally-west',x:22.8,bottom:6.23,top:11.8},{id:'tally-east',x:28.4,bottom:10.8,top:13.05},
      {id:'ossuary',x:14.7,bottom:-7.42,throughBoards:true,top:6.55}, {id:'broken-span',x:25.6,bottom:.06,top:7.6},
      {id:'gallery-junction',x:34,bottom:-7.42,throughBoards:true,top:7.75}, {id:'sling',x:49.9,bottom:.06,top:7.35},
      {id:'outfall',x:54,bottom:-7.42,throughBoards:true,top:6.15}],
    rooms: [room('causeway', 'The Siege Causeway', 0, 0), room('breach','The Main Gate',18,0),room('sling','The Ram Sling',23,1),room('weir','The Sealed Stair',36,1),room('return','Outfall Landing',49,0),room('drum','Counterweight Court',57,1),room('head', 'Headworks', 81, 1), room('bell', 'The First Bell Chamber', 121, 2), room('brake', 'The Flood Brake', 147, 2),
      gallery('ledger','The High Tally',21,36,10.6,17),gallery('cistern','The Empty Cistern',39,58,-9,-1.5),
      gallery('crypt','The Catacombs',12,58,-9,-1.5),gallery('outer','The Outer Galleries',13,62,4,14),
      gallery('hammer-walk', 'The Hammer Walk', 96.8, 110.1, .28, 4)],
    checkpoints: [cp('approach', 'Bell causeway', 3, 0), cp('ropes','Rope shelter',12.5,0),cp('drum','Drum refuge',61,0), cp('head', 'Headworks shelter', 92, 0), cp('bell', 'Bell landing', 123, 8.5)],
    fixtures: [
      back(0, 0),
      f('school','inscription','Trace the pulley diagram',18,0,{
        text:'A stone in a brass cage. A cradle at the other end. Pull on either landing to trade their places. A second rope rings the watch bell over the ram. Strike the bell or pull its rope to draw the watch. Above, climb the long chain and jump right. The sentry checks the winding teeth. Ring the west pulley bell to turn him away. Catch the short chain in flight. The ledger rests on its east lip.',
        clue:'Trade the stone for the cradle at either landing. Jump from the long chain to the short one above the cradle.'}),
      f('slingRest','inscription','Listen through the rope shelter wall',11.3,0,{
        text:'There are no voices on the other side. Only a rope turning slowly on wet timber. Then a child counts to eleven and starts again.'}),
      f('watchBell','control','Ring the pulley watch bell',16.05,0,{soundAt:{x:23.86,y:6.2}}),
      f('watchPin','control','Unfold the rigger’s crossing',28,7.5,{flag:'cradle-catch',used:'The crossing locks between the roofs.'}),
      f('cradleFoot','control','Trade stone and cradle',19.7,0,{flag:'~cradle-up'}),
      f('cradleHead','control','Call or lower the cradle',20.6,6.2,{flag:'~cradle-up'}),
      f('ramBell','control','Ring the bell over the ram',21,0,{soundAt:{x:30,y:0}}),
      f('gateBell','control','Draw the sentry to the west bell',29.4,7.5,{soundAt:{x:40.7,y:7}}),
      f('highTally','inscription','Read the names under the eaves',33,12.6,{
        text:'Children first. Two to a sling. Mara signed for eleven crossings. The last mark is a wet thumbprint, small enough to fit inside the ring of her seal.',
        clue:'Mara ferried children over the gate in the work slings. Eleven journeys are marked.'}),
      f('escapePlan','inscription','Unroll the evacuation drawing',27,0,{
        text:'Three flights rise over the gate. Both disappear under fresh mortar. An arrow points from three bronze pegs to a square socket west of the gate.',
        clue:'Inspect three pegs at the gate. The socket below them releases the buried evacuation stair.'}),
      f('pegCuts','inscription','Inspect three bronze pegs',35.2,0,{
        text:'The stones are black above the pegs, pale beneath. A stair sheltered this strip for years. The garrison walled it up from the dry side.',
        clue:'Match the pegs to the drawing by the ram. Turn the square latch just east of the pegs.'}),
      f('squareLatch','control','Turn the buried stair latch',36.8,0,{
        discovery:[{evidence:'pegCuts'},{evidence:'escapePlan'}],flag:'rescue-stair',used:'The stone treads slide out. The evacuation stair crosses the gate.'}),
      f('cisternBell','control','Ring the outfall bell',42.3,-6.5,{soundAt:{x:51,y:-7.5}}),
      f('ballast','inscription','Read the ballast scale',49,-3.45,{
        text:'When the drain opens the suspended bucket fills. The inspection cradle rises opposite it. The bucket bears a mould of the same three pegs as the gate.',
        clue:'The burial drain powered an evacuation lift. The gate stair and cistern were built together.'}),
      f('runMark','inscription','Read the runner marks',46,7,{
        text:'Beyond the next chain, hold a heavy strike until the three teeth appear. Dash along the planks and release during the dash against the brass pin. The return span will drop.',
        clue:'On the east span release a full charge during a dash against the brass pin to bridge the gap behind you.'}),
      f('runPin','clamp','Dash and release a full charge',59,6,{flag:'runner-span'}),
      f('siegePlan','inscription','Read the charcoal plan',6,0,{text:'They call the First Bell black since the siege fires. The March holds the gate wheel. The League wants its water. Climb the brass chain for the outer spans or drop through the boards to the graves. All roads meet at the great drum.',clue:'The Black Bell is the First Bell. Its gate, upper spans and burial drains meet at the counterweight.'}),
      f('refuge','control','Decide the refugee passage',9,0,{hideAfter:'passage-set'}),
      f('sluiceOrder','inscription','Read the stone mason’s sequence',17.6,-7.5,{text:'Vent the tomb. Close the river mouth. Pull the bone chain last. Vara counted forty locked houses here before the third stroke.',clue:'The mason saw forty doors locked before Miloš sounded the third stroke.'}),
      f('tombVent','control','Vent the tomb',21,-5.4,{puzzle:'tomb'}),
      f('mouth','control','Close the river mouth',29,-7.5,{puzzle:'tomb'}),
      f('bones','control','Pull the bone chain',37,-7.5,{puzzle:'tomb'}),
      f('ossuaryKey','inscription','Examine the empty key moulds',48,-7.5,{text:'Each mould bears a house number. A receipt for bronze names the gate drum. Miloš: I heard no one at the doors. I thought they had gone.',clue:'Numbered moulds trace missing house keys to the drum foundry.'}),
      f('gateLoad','clamp','Cut the ram sling',24,0,{flag:'ram-fallen'}),
      f('gateWheel','control','Raise the gate wheel',38.7,0,{flag:'siege-gate'}),
      f('gateReturn','control','Unbar the gate from behind',43,0,{flag:'siege-gate'}),
      f('vaultCache','inscription','Read the gate smith’s tally',28,-4.6,{discovery:[{flag:'ossuary-cache'}],text:'Four shields for one gate. The smith scratched a name from each before issuing it again.',clue:'Gate shields passed between occupying companies.'}),
      f('hammerSplit','clamp','Striped brace · Hold K with hammer for 0.7s',26,-4.6,{flag:'ossuary-cache'}),
      f('galleryWinch','control','Lower the gallery bridge',44,9.7,{flag:'gallery-bridge'}),
      f('sight','inscription','Read the lookout’s warning',57,8.65,{text:'The brass stage rises when Vuk breaks the chain. Jump from its lip as the axe falls. The keys are inside the weight.',clue:'The brass stage at the gate drum rises when Vuk cuts the brake.'}),
      f('hammerWalk', 'inscription', 'Read the wheelwright’s marks', 102.8, 1.62, { text: 'The walk above the canal was built so a wheelwright could cross while the headworks ran. The lower cage has its own release.', clue: 'The hammer walk overlooks the coupling and descends at the cage; the cage still needs its release.' }),
      f('watch', 'npc', 'Speak with the bell tender', 11, 0, {
        person: 'tender',
        text: 'Tender: They brought fresh rope last night. Said they would break the siege with water. There are still children in the low streets. The last bell never brought anyone up here to take their names.',
        later: 'Tender: If the bell rings now, everyone below will hear it.',
        followups: [{ requires: [{ flag: 'captain-2' }, { flag: 'flood-stopped' }], text: 'Tender: Two strokes now?\n\nMiloš: Send runners. Knock at every door. I will tell them who rang the third.', journal: 'With the brake set, Miloš asks the tender to warn households by hand.' },
          {requires:[{flag:'passage-open'}],text:'Tender: I counted the children twice at the drum shelter. A League scout slipped behind them.'},{requires:[{flag:'passage-shut'}],text:'Tender: The families are still below. I sent them lamp oil. Our west stair is clear.'},
          { requires: [{ flag: 'tower-warning' }, { folio: 4 }], text: 'Tender: One stroke to test the hammer. They haven’t called for water yet. The brake is on the high gantry past the bell.' }],
      }),
      f('notes', 'inscription', 'Read the brake plate', 85, 0, { text: 'The hammer latch is scored for breaking if the brake jams. Release the latch before the arresting lever. An open head gate floods the lower streets.',
        clue: 'Flood brake · Break the scored latch, then throw the arresting lever.' }),
      f('haul', 'clamp', 'Strike the hoist’s scored coupling', 98, -3, { flag: 'bell-hoist' }),
      f('lower', 'control', 'Send or call the bell hoist', 110, -3, { flag: '~bell-up', needs: ['bell-hoist'], blocked: 'The hoist coupling still grips the brake. Follow the scored fitting back along the chain.' }),
      f('upper', 'control', 'Call the bell hoist', 122.5, 8.5, { flag: '~bell-up', needs: ['bell-hoist'], blocked: 'The hoist coupling still grips the brake.' }),
      f('shortcut', 'control', 'Release the service stair grille', 126, 8.5, { flag: 'bell-postern' }),
      f('gong', 'inscription', 'Read the gatekeepers’ duty plate', 125.5, 0, {
        text: 'FLOOD WATCH. The tower watch shall answer to the steward and the gatekeepers shall answer to the watch. Below it, in a different hand: who answers to the people in the water?',
        clue: 'Someone added a question to the duty plate about who answers to the flooded wards.' }),
      f('finalCaptain', 'npc', 'Hear Marshal Sava’s order', 130, 8.5, {
        person: 'sava', hideAfter: 'challenge-bell',
        text: 'Sava: The siege line has reached the old bridges. There is time for one order. Ring the bell, Miloš. It is what we are trained to do.\n\nMiloš: They gave me three strokes and called it mercy. Show me the names of the people you sent uphill.',
        later: 'Miloš: I have heard that order once already.' }),
      f('folio', 'folio', 'Read Vara’s final account', 152, 8.5, { groupClear: [2], blocked: 'Marshal Sava bars the upper platform.' }),
      f('latch', 'clamp', 'Break the hammer latch with an overhead strike', 158, 10.7, { flag: 'brake-latch', strong: true }),
      f('brake', 'control', 'Throw the flood brake', 163, 10.7, { flag: 'flood-stopped', needs: ['brake-latch'], groupClear: [2], blocked: 'Free the scored latch and reach the arresting lever.' }),
      f('ending', 'choice', 'Decide where the Chronicle will go', 170, 8.5, { needs: ['flood-stopped'] }),
    ],
    puzzles:[{id:'tomb',steps:['tombVent','mouth','bones'],result:'tomb-dry',reset:'Backwash · Vent first, then mouth and chain.',complete:'Drain open. The water fills the bucket and raises the inspection cradle beyond the gate.'}],
    wet:[{x:13.2,w:3.4,y:0},{x:44.3,w:7.4,y:-7.5,after:'tomb-dry'},{x:58.1,w:4,y:0}],
    loads:[{flag:'ram-fallen',x:30,y:0,start:5.45,width:5}],
    gates: [hatch('siege-gate',41,0,5.6),hatch('tomb-dry',39,-7.5,6.3),hatch('captain-4',82,0,9),
      hatch('passage-open',7.6,3.25,3,'wood'),hatch('bell-postern', 129, 2.8, 4.2)],
    bridges: [{flag:'rescue-stair',solid:beam(34.6,3.7,2.3,true)},{flag:'rescue-stair',solid:beam(37,3.8,4.5,true)},{flag:'rescue-stair',solid:beam(39,5.7,6.3,true)},
      {flag:'runner-span',solid:beam(48,4,6.5,true)},{flag:'gallery-bridge',solid:beam(36.4,3.65,7,true)},{flag:'cradle-catch',solid:beam(24,3.5,6.2,true)},{flag:'passage-open',solid:beam(6,9,3.25,true)},{ flag: 'bell-postern', solid: beam(126, 8, 5.35, true) }],
    lifts: [{id:'cradle',x:17.2,w:3.1,bottom:0,top:6.2,power:'cradle-up',upper:'cradle-up'},
      {id:'cistern',x:43.9,w:3,bottom:-7.5,top:-4.67,power:'tomb-dry',upper:'tomb-dry'},
      {id:'returnStroke',x:72.6,w:3,bottom:0,top:1.58,power:'stroke',upper:'stroke'},
      {id:'drum',x:66,w:4.1,bottom:0,top:2.48,power:'stage-up',upper:'stage-up'},{ id: 'bell', x: 110, w: 8.4, bottom: -3, top: 8.5, power: 'bell-hoist', upper: 'bell-up' }],
    water: [{x:40,w:12,high:-6.3,low:-8.8,release:'tomb-dry'},{ x: 108, w: 15, high: -3.3, low: -6.1, release: 'flood-stopped' }],
    enemies: [{...foe('warden',35,0,24,40),faction:'iron',contest:'gate',loot:'sword:march'}, {...foe('bow',43,7,40,48),faction:'salt'},
      { ...foe('duelist', 139, 8.5, 132, 147), name: bosses.bell.name, captain: 'final', boss: 'bell' }, foe('armiger', 103.5, -3, 99.5, 109),
      {...foe('armiger',74,0,65,80),boss:'weight',captain:'mid',name:bosses.weight.name,faction:'iron'},
      {...foe('hook',26,0,24,40),faction:'salt',contest:'gate'},
      {...foe('armiger',32,-7.5,24,38),faction:'iron',loot:'hammer:crypt'},
      {...foe('duelist',22,6.2,20.5,23.9),faction:'iron',duty:'winch',loot:'sword:lookout'},
      {...foe('hook',51,0,46,56),faction:'salt',wake:'passage-open'},
      {...foe('spear',46,-7.5,45,52),faction:'salt'}],
  },
]

export function roomAt(area: number, x: number, y: number) {
  const rooms = areas[area].rooms
  const alternate = rooms.find(r => r.gallery && x >= r.from && x < r.gallery.to && y >= r.gallery.low && y < r.gallery.high)
  if (alternate) return alternate
  if (area === 0) return areas[0].rooms[zone(x, y)]
  for (let i = rooms.length - 1; i > 0; i--) if (!rooms[i].gallery && x >= rooms[i].from) return rooms[i]
  return rooms[0]
}

export function entry(area: number, side: 'east' | 'west') {
  const map = areas[area]
  if (side === 'west') return map.checkpoints[0]
  return map.fixtures.find(fixture => fixture.id === 'next') ?? map.checkpoints.at(-1)!
}
