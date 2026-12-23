import { bosses, type Boss } from './bosses'
import { startKit } from './kit'
import { enemyArchetypes } from './enemies'
import { controlText } from './input'
import { areas, type Area, type Faction, type Spawn } from './campaign'
import type { TraversalChain } from './level'

export const arenaIndex = 6
export const arenaCap = 4
export const pitSlots = [104, 106.5, 109, 111.5, 114, 116.5]
const gallery = { x: 112, w: 5.6, y: 2.46, h: .24, kind: 'beam', oneWay: true } as const
export const arenaChains: readonly TraversalChain[] = [
  { id: 'garrison-west', x: 35.4, bottom: .03, top: 3.45 },
  { id: 'garrison-middle', x: 40.6, bottom: 1.5, top: 5.65 },
  { id: 'garrison-east', x: 46, bottom: 2.1, top: 6.2 },
]
const descriptions: Record<Spawn['type'], [string, string, Faction]> = {
  warden: ['Shield warden', 'Front guard and shield breaks', 'iron'],
  spear: ['Spear sentinel', 'Long thrusts and a vulnerable haft', 'iron'],
  bow: ['Crossbowman', 'Ranged pressure with a visible reload', 'salt'],
  hook: ['Hook guard', 'Pulling attacks that bypass a normal guard', 'salt'],
  lamp: ['Lamp keeper', 'Close strikes and a smoke hazard', 'lamp'],
  duelist: ['Duelist', 'Feints and committed blade attacks', 'pale'],
  armiger: ['Armiger', 'Slow hammer and a ground-level impact', 'iron'],
}
interface DrillEntry { id: string; label: string; role: string; type: Spawn['type']; faction: Faction; captain?: Spawn['captain']; drill?: Spawn['drill'] }
export const arenaRegistry: DrillEntry[] = enemyArchetypes.map(type => {
  const [label, role, faction] = descriptions[type]
  return { id: type, label, role, faction, type }
})
const factionNames: Record<Faction, string> = { iron: 'Iron March', salt: 'Salt League', lamp: 'Veiled Lamp', pale: 'Pale Standard' }
for (const area of areas) for (const spawn of area.enemies) {
  if (spawn.captain || spawn.encounter || arenaRegistry.some(entry => entry.type === spawn.type && entry.faction === area.faction)) continue
  const [label, role] = descriptions[spawn.type]
  arenaRegistry.push({ id: `${spawn.type}-${area.faction}`, label: `${label} · ${factionNames[area.faction]}`, role, type: spawn.type, faction: area.faction })
}
arenaRegistry.push(
  { id: 'court-pattern', label: 'Veteran blade', role: 'A plated duelist with heavy opening attacks', type: 'duelist', faction: 'pale', captain: 'mid' },
  { id: 'marshal-pattern', label: 'Command blade', role: 'A plated duelist who changes tempo under pressure', type: 'duelist', faction: 'pale', captain: 'final' },
  { id: 'rush-drill', label: 'Drill · Shield rush', role: 'Braces low. Jump, parry or dodge. Charge to break the shield.', type: 'warden', faction: 'iron', drill: 'rush' },
  { id: 'air-drill', label: 'Drill · Upward spear', role: 'Draws the spear up at airborne targets. Bait, land short and punish.', type: 'spear', faction: 'iron', drill: 'airThrust' },
  { id: 'sweep-drill', label: 'Drill · Spear sweep', role: 'Pulls back low. Jump over it or guard. Disarm to stop the move.', type: 'spear', faction: 'iron', drill: 'sweep' },
  { id: 'slam-drill', label: 'Drill · Hammer slam', role: 'Jump the line, or land a heavy strike during >!< to stop the slam.', type: 'armiger', faction: 'iron', drill: 'slam' },
  { id: 'ranged-drill', label: 'Drill · Close on a crossbow', role: 'Use the cover beneath the gallery. The bow changes posts after two shots and can follow at the west edge.', type: 'bow', faction: 'salt' },
  { id: 'counter-drill', label: 'Drill · Retreat and counter', role: 'Backsteps before committing. Wait out the blade and punish recovery.', type: 'duelist', faction: 'pale', drill: 'counter' },
)

export function arenaOpponent(id: string, x: number, passive: boolean): Spawn | undefined {
  const entry = arenaRegistry.find(e => e.id === id)
  const raised = id === 'ranged-drill'
  const edge = gallery.x + gallery.w
  if (!entry || raised && (x < gallery.x + .7 || x > edge - .7)) return
  const y = raised ? gallery.y + gallery.h : 0
  return { type: entry.type, faction: entry.faction, captain: entry.captain, name: entry.label, x, y,
    min: 103, max: 118.4,
    practice: passive ? 'passive' : entry.drill ? 'drill' : undefined, drill: entry.drill, cadence: entry.drill ? 3.25 : undefined,
    posts: raised ? [112.85, 116.7] : undefined, drop: raised ? { edge: gallery.x, toX: gallery.x - .75, fromY: y, toY: 0 } : undefined }
}

export function practiceTargets(cadence: number): Spawn[] {
  return [
    { type: 'duelist', name: 'Practice partner', x: 53, y: 0, min: 52, max: 54, practice: 'passive' },
    { type: 'warden', name: 'Shield partner', x: 59, y: 0, min: 58, max: 60, practice: 'passive' },
    { type: 'duelist', name: 'Armored partner', x: 65, y: 0, min: 64, max: 66, captain: 'mid', practice: 'passive' },
    { type: 'duelist', name: 'Guard instructor', x: 72, y: 0, min: 71, max: 73, practice: cadence ? 'drill' : 'passive', cadence },
  ]
}

export const arenaMap: Area = {
  name: 'Training Arena', faction: 'iron', landmark: 'The ruined garrison yard', objective: 'Practice in the garrison yard.',
  width: 120, top: 15, bottom: -9,
  floors: [
    { x: -3, y: -3, w: 123, h: 3 }, { x: -4, y: -4, w: 1, h: 19, kind: 'wall' },
    { x: 119, y: 0, w: 1, h: 16, kind: 'wall' },
    { x: 6.5, y: 0, w: .72, h: .72, kind: 'step', traversal: 'vault' },
    { x: 11.75, y: 1.26, w: 1.6, h: .5, kind: 'beam', traversal: 'slide' },
    { x: 17.5, y: .12, w: 2.7, h: 1.1, kind: 'step' },
    { x: 22, y: 2.4, w: 3.6, h: .36, kind: 'beam', oneWay: true },
    { x: 27.4, y: .4, w: .8, h: 5, kind: 'wall', traversal: 'kick' },
    { x: 32.8, y: .48, w: 2.2, h: .39, kind: 'step' },
    { x: 37.2, y: 1.1, w: 2.2, h: .42, kind: 'beam', oneWay: true },
    { x: 47.6, y: 2.43, w: 3.8, h: .43, kind: 'beam', oneWay: true },
    { x: 66.9, y: 1.68, w: 2.1, h: .34, kind: 'beam', oneWay: true },
    { x: 117.58, y: 1.12, w: 1.37, h: .24, kind: 'beam', oneWay: true }, gallery,
  ],
  rooms: [
    { id: 'movement', name: 'Garrison Course', from: 0, shelter: 0 },
    { id: 'chains', name: 'Hoist Gallery', from: 32, shelter: 0 },
    { id: 'combat', name: 'Practice Yard', from: 49, shelter: 0 },
    { id: 'mechanisms', name: 'Winch House', from: 77, shelter: 1 },
    { id: 'sparring', name: 'Sparring Ground', from: 96, shelter: 0 },
  ],
  checkpoints: [{ id: 'yard', name: 'Garrison entrance', x: 2.7, y: 0 }, { id: 'apron', name: 'Safe apron', x: 97, y: 0 }],
  fixtures: [
    { id: 'course-notes', kind: 'inscription', label: 'Read the course markers', x: 3.5, y: 0,
      text: 'Run and jump at brass coping. Ctrl slides under a low beam. Jump into a ledge to mantle. At a braced pier, press toward the wall and jump while airborne.' },
    { id: 'chains-notes', kind: 'inscription', label: 'Read the hoist marks', x: 32, y: 0,
      text: 'E grabs a brass chain. Climb with W or S. Jump with a direction to launch across, jump alone to go up, or add Down for a controlled drop.' },
    { id: 'mace-notes', kind: 'inscription', label: 'Read the practice-yard drill', x: 55.5, y: 0,
      text: 'J swings. Keep running before the swing to carry your weight into it. Hold K against a shield, or press it in the air to strike on landing. Hold Q facing the blow. Tap Q just before contact to parry.' },
    { id: 'trainer', kind: 'npc', person: 'ferryman', label: 'Speak with the yard keeper', x: 77.7, y: 0,
      text: 'Ferryman: Strike the bell or pull its rope. Trade the stone and cradle at the next lever. The first catch takes the strain. The second moves the gate. If it jams, set them back and try again.' },
    { id:'practiceBell',kind:'control',label:'Ring the load bell',x:79.6,y:0,soundAt:{x:85,y:0}},
    { id:'practiceLift',kind:'control',label:'Trade stone and cradle',x:86,y:0,flag:'~cradle-up'},
    { id:'practicePin',kind:'clamp',label:'Dash and release a full charge',x:69,y:0,flag:'runner-span'},
    { id: 'hand', kind: 'control', label: 'Set the load catch', x: 81.4, y: 0, puzzle: 'winch' },
    { id: 'haul', kind: 'control', label: 'Pull the gate lever', x: 84.5, y: 0, puzzle: 'winch' },
    { id: 'fitting', kind: 'clamp', label: 'Strike the cracked practice lock', x: 91, y: 0, flag: 'practice-lock', strong: true },
    { id: 'station', kind: 'station', label: 'Open sparring controls', x: 99, y: 0 },
    { id: 'ringGate', kind: 'control', label: 'Raise the sparring grille', x: 100.65, y: 0, flag: 'pit-open' },
    { id: 'ringStation', kind: 'station', label: 'Open ring-side controls', x: 110.15, y: 0 },
  ],
  lifts:[{id:'cradle',x:85,w:2.2,bottom:0,top:2.55,power:'cradle-up',upper:'cradle-up'}],
  gates: [
    { id: 'winch-open', style: 'iron', solid: { x: 87.5, y: 0, w: .76, h: 2.3, kind: 'wall' } },
    { id: 'practice-lock', style: 'cracked', solid: { x: 91.75, y: 0, w: .85, h: 2.2, kind: 'wall' } },
    { id: 'pit-open', style: 'iron', solid: { x: 101.3, y: 0, w: .86, h: 5.1, kind: 'wall' } },
  ],
  puzzles: [{ id: 'winch', steps: ['hand', 'haul'], result: 'winch-open', reset: 'The catches spring back. Ask the keeper about the load catch.', complete: 'The winch takes the strain. The gate rises.' }],
  enemies: [],
}

export const drills = [
  { id: 'vault', x: 4.5, y: 0, text: () => `Vault the brass coping with ${controlText('jump')} while running.` },
  { id: 'slide-through', x: 9, y: 0, text: () => `Run and press ${controlText('slide')} to pass under the low beam.` },
  { id: 'mantle', x: 14, y: 0, text: () => `Tap ${controlText('jump')} in place, then hold right as you rise to catch the broken stair.` },
  { id: 'kick', x: 25.9, y: 0, text: () => `Jump toward the braced pier. At contact press ${controlText('jump')} again.` },
  { id: 'chain-transfer', x: 33.9, y: .87, text: () => 'Grab the first chain with E. Climb, launch toward the next chain, and grab it with E.' },
  { id: 'chain-impact', x: 45.4, y: 0, text: () => 'Launch right off the last chain. Press K in the air and strike the partner below when you land.' },
  { id: 'shield-break', x: 55.5, y: 0, text: () => 'Hold K to break the practice shield from the front.' },
  { id: 'dash-charge-hit', x: 60.8, y: 0, text: () =>
    `Charge with ${controlText('heavy')}, dash right with ${controlText('dodge')}, then release before the dash ends to hit the armored partner. Three teeth signal full charge.` },
  { id: 'parry', x: 69.5, y: 0, text: () => 'Enable the guard instructor at the station or in Practice Controls. Face them and tap Q just before the strike.' },
  { id: 'arena-puzzle', x: 78.9, y: 0, text: () => 'Ask the keeper how to operate the two catches, then open the winch gate.' },
]

export class TrainingSession {
  kit = startKit(true)
  boss?: Boss
  opponents(): Spawn[] {
    if (!this.boss) return [...practiceTargets(this.cadence), ...this.roster]
    const spec = bosses[this.boss]
    return [{ type: spec.type, boss: this.boss, name: spec.alias, faction: spec.faction,
      captain: this.boss === 'march' ? undefined : this.boss === 'bell' ? 'final' : 'mid',
      x: 111, y: 0, min: 102.8, max: 118.35 }]
  }
  guided = false
  invulnerable = false
  cadence = 0
  selection = { id: 'warden', count: 1, passive: false }
  roster: Spawn[] = []
  completed = new Set<string>()
  skipped = new Set<string>()
  get task() { return drills.find(drill => !this.completed.has(drill.id) && !this.skipped.has(drill.id)) }
}
