import type { Progress } from './save'

export const warningFlag = '5:tower-warning'
export type TowerStage = 0 | 1 | 2 | 3 | 4
export const towerNotes = [
  'The First Bell stands dark above the drowned roofs.',
  'Lamps have appeared in the belfry. The watch has returned.',
  'The hoisting chains at the First Bell are moving.',
  'The watch has raised the hammer. Reach the flood brake before the lower gates are opened.',
  'The brake holds. The tower’s chains have gone slack.',
]

export function towerStage(save: Progress): TowerStage {
  if (save.flags.includes('5:flood-stopped')) return 4
  if (save.folios.includes(4)) return 3
  if (save.folios.includes(3)) return 2
  return save.folios.includes(1) ? 1 : 0
}

export function warningDue(save: Progress, sheltered: number, x: number) {
  return save.area === 5 && sheltered === 0 && x > 6 && x < 20 && towerStage(save) === 3 && !save.flags.includes(warningFlag)
}
