import type { Move } from './combat'
import type { Progress } from './save'
import type { Spawn } from './campaign'


export const bosses = {
  march: {
    area: 0, name: 'Ser Branik', alias: 'March shield', type: 'warden', faction: 'iron',
    left: 94.85, right: 106.65, hp: 4, reward: 'heater',
    stages: ['Shield line', 'Last stand'], first: ['slash','rush'], last: ['counter','cleave','slash'],
    warning: 'Branik locks the hall · Sidestep the rush. Break his shield or cross behind him.',
    goal: 'Break the March line below the watch gallery. Hear Branik if he yields, then raise the gate.',
    record: 'A press slip under the shield lining dates delivery to the sixth. Compare the bridge notice in Folio I. The March posted it after the crossing fell.',
    result: 'Sixth day on the press slip · Spare heater at the guard post. Reach the gate lever.',
  },
  sluice: {
    area: 1, name: 'Vesna, Sluice Executioner', alias: 'Wheel striker', type: 'armiger', faction: 'salt',
    left: 48.97, right: 60.82, hp: 7, reward: 'hammer',
    stages: ['Intake', 'Backwash'], first: ['slam','slash'], last: ['hook','slam','cleave'],
    warning: 'Vesna strikes the floor · Jump the amber line. Use the side walks and punish the reset.',
    goal: 'Descend below the west wheel. Stop Vesna at the freight cage and search the warehouse.',
    record: 'A tally on Vesna’s hammer counts parish flour as ballast for the siege lift. The League was still taking grain when it claimed the lower wards were empty. Compare Folio II.',
    result: 'Parish grain used as ballast · Claim the hammer at the cage. The freight cage is free.',
  },
  weight: {
    area:5, name:'Vuk, Counterweight Warden', alias:'Chain sentinel', type:'armiger', faction:'iron',
    left:64, right:81, hp:7, reward:'tower:warden',
    stages:['Locking stroke','Free drum'], first:['cleave','slash'], last:['slam','hook','cleave'],
    warning:'Vuk guards the drum · Evade the axe. The brass stage will rise at half strength.',
    goal:'Pass the Counterweight Warden. Use the rising stage to jump his low strikes.',
    record:'Vuk’s counterweight carries a list of households. Their door keys were melted into the weight before Miloš ever rang the bell.',
    result:'The drum turns. Inspect the Warden’s pavise and strike the headworks coupling.',
  },
  bell: {
    area: 5, name: 'Marshal Sava', alias: 'Bell blade', type: 'duelist', faction: 'pale',
    left: 131.2, right: 149.55, hp: 8, reward: null,
    stages: ['Watch oath', 'Third stroke'], first: ['duel','counter','duel'], last: ['sweep','cleave','counter'],
    warning: 'Sava holds the bell walk · Parry the blade. Jump the sweep. Leave the raised blade room.',
    goal: 'Pass Sava on the high walk. Find Vara’s last leaf and break the hammer latch.',
    record: 'The fresh order in Sava’s glove repeats the steward’s words from Folio IV. Three strokes, no public warning. Miloš has left the rope untouched. Vara’s last leaf names the brake.',
    result: 'The order repeats the old command · Take the final leaf and set the brake.',
  },
} as const satisfies Record<string, {
  area: number; name: string; alias: string; type: Spawn['type']; faction: string
  left: number; right: number; hp: number; reward: string | null
  stages: readonly string[]; first: readonly Move[]; last: readonly Move[]
  warning: string; goal: string; record: string; result: string
}>
export type Boss = keyof typeof bosses
export const bossIds = Object.keys(bosses) as Boss[]
export const intro = (boss: Boss) => bosses[boss].area + ':challenge-' + boss
export function resolved(save: Progress, id: Boss) {
  if (id === 'weight') return save.flags.includes('5:captain-4')
  if (id === 'march') return save.encounters.branik ? save.encounters.branik.outcome !== 'fight' : save.flags.includes('0:courtyard')
  return save.flags.includes(id === 'sluice' ? '1:captain-4' : '5:captain-2')
}
export function bossMove(id: Boss, second: boolean, count: number, distance: number, rise: number, shield: boolean): Move | undefined {
  const pattern = second ? bosses[id].last : bosses[id].first
  const next = pattern[count % pattern.length]
  if (rise > 1.48 || rise < -1.3) return
  if (id === 'march' && shield && !second && distance > 2.86 && distance < 5.5) return 'rush'
  if (next === 'slam' && Math.abs(rise) < .2 && distance < (second ? 5.4 : 4.25)) return next
  if (next === 'hook' && distance < 3.59) return next
  if (distance > (next === 'cleave' || next === 'sweep' ? 3.38 : next === 'slash' ? 2.44 : 2.72)) return
  return next === 'rush' || next === 'slam' ? 'slash' : next
}
