import type { Followup, Knowledge } from './campaign'
import { keyFor, type Progress } from './save'

const scoped = (area: number, id: string) => /^\d+:/.test(id) ? id : keyFor(area, id)

export function knows(progress: Progress, area: number, conditions: readonly Knowledge[] = []) {
  return conditions.every(rule =>
    (rule.folio === undefined || progress.folios.includes(rule.folio)) &&
    (rule.evidence === undefined || progress.witnessed.includes(scoped(area, rule.evidence))) &&
    (rule.flag === undefined || progress.flags.includes(scoped(area, rule.flag))))
}

export function nextStory(progress: Progress, area: number, branches: readonly Followup[] = []) {
  return branches.find(branch => knows(progress, area, branch.requires))
}
