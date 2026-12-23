import { controlText } from './input'

export const practices = ['jump', 'mantle', 'shield', 'mechanism', 'drop', 'look', 'guard', 'fall', 'vault', 'slide', 'kick', 'chain'] as const
export type Practice = typeof practices[number] | 'slide-through' | 'chain-launch' | 'chain-transfer' | 'chain-impact' | 'parry' | 'shield-break' | 'arena-puzzle' | 'running-hit' | 'dash-charge-hit'

export function tutorialHint(completed: readonly Practice[], x: number, y: number, shield: boolean, catchInReach: boolean, ledge: boolean) {
  const missing = (practice: Practice) => !completed.includes(practice)
  const control = controlText
  if (x < 12 && y > -1 && missing('jump')) return `${control('jump')} · Hold to clear the gap.`
  if (x >= 14 && x < 18 && y > -1 && missing('vault')) return `${control('jump')} while running · Vault the low coping.`
  if (x >= 23.7 && x < 28 && y > .1 && missing('slide')) return `${control('slide')} while running · Slide beneath the low beam.`
  if (x > 71 && x < 77 && y < -4 && y > -9 && missing('kick')) return `${control('jump')} against the braced pier · Kick away while airborne.`
  if (x >= 16 && x < 29 && y > -2 && missing('mantle')) return `${control('jump')} + direction · Move into the stone lip to climb up.`
  if (catchInReach && missing('mechanism')) return `${control('light')} · Strike the scored catch from the west. Keep clear of the pennants.`
  if (shield && missing('shield')) return `${control('heavy')} · Hold for a charged blow against a raised shield.`
  if (shield && missing('guard')) return `${control('guard')} · Face the blow to guard. Tap just before it lands to parry.`
  if (x > 51 && x < 77) {
    if (ledge && missing('look')) return `Hold ${control('down')} at the edge to look below.`
    if (y < 0 && missing('drop')) return `${control('down')} + ${control('jump')} · Drop through brass-marked boards.`
    if (y < -.5 && missing('fall')) return `${control('heavy')} in the air · Strike downward.`
  }
  return ''
}
