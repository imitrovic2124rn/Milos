import { bosses, bossIds, intro, resolved } from './bosses'
import { areas } from './campaign'
import { keyFor, type Progress } from './save'

export function objective(save: Progress) {
  const has = (flag: string) => save.flags.includes(keyFor(save.area, flag))
  const known = (id: string) => save.witnessed.includes(keyFor(save.area, id))
  const leads: string[] = []
  if (save.area === 1 && save.witnessed.includes('0:testimony-branik') && !has('quay-gantry')) leads.push('Give Branik’s countersign to Iven at Debt Quay.')
  if (save.area === 3 && known('chapelMark') && !has('inspection-walk')) leads.push('Look for Nera’s marked inspection pin beyond the pressure gate.')
  if (save.area === 4 && known('masonsSurvey') && !has('mara-span')) leads.push('Take the footwalk survey back to Mara.')
  if (save.area === 4 && known('captain') && save.folios.includes(3) && !has('radan-court-challenge') && !has('court-parley'))
    leads.push('Show Radan the signed flood order before he enters the court.')
  if(save.area===5&&!has('rescue-stair')){
    if(known('pegCuts')&&known('escapePlan'))leads.push('Turn the square latch between the three bronze pegs and the gate wheel.')
    else if(known('pegCuts'))leads.push('Find the evacuation drawing by the ram.')
    else if(known('escapePlan'))leads.push('Look for the bronze pegs west of the gate wheel.')
  }
  const goal = (id: string, text: string) => ({ id, text, leads })
  if (save.ending) return goal('record-decided', 'Miloš has decided who will keep the Chronicle.')
  if (save.area === 5 && has('flood-stopped')) return goal('choose-record', save.folios.includes(5)
    ? 'The brake holds. Decide who will keep the complete Chronicle.' : 'The brake holds. Recover Vara’s last account in the bell chamber.')
  if (save.folios.includes(save.area) && save.area < 5) return goal('onward', 'The district’s folio is recovered. Follow the road onward or return for optional leads.')
  for (const id of bossIds) {
    if (bosses[id].area === save.area && !resolved(save,id) &&
      (save.flags.includes(intro(id)) || id === 'sluice' && has('mill-routed') || id === 'bell' && has('bell-hoist')))
      return goal('face-' + id, bosses[id].goal)
  }
  if (save.area === 0 && resolved(save,'march') && !has('courtyard')) return goal('raise-gate','The March line is broken. Clear the gate detail and raise the courtyard gate above the stair.')
  if (save.area === 5 && resolved(save,'weight') && !has('bell-hoist') && !resolved(save,'bell')) return goal('headworks','The gate drum is free. Strike the scored coupling below the hammer walk.')
  if (save.area === 5 && resolved(save,'bell') && !has('brake-latch')) return goal('break-latch','Take the last leaf and strike the hammer latch on the raised gantry.')
  switch (save.area) {
    case 0:
      if (has('courtyard')) return goal('upper-walk', 'Ascend the gate hall stair and search the bell walk for Vara’s first leaf.')
      if (known('ferryman')) return goal('shaft', 'Follow the ferryman’s lead down the chain shaft. Find Vara’s trail in the gate hall.')
      break
    case 1:
      if (has('mill-routed')) return goal('freight-cage', 'Ride the freight cage to the galleries and search the warehouse for Vara’s account.')
      break
    case 2:
      if (has('archive-open')) return goal('archive-leaf', 'The reading room is open. Search the archive for the witnesses’ folio.')
      break
    case 3:
      if (has('pressure-off')) return goal('dry-chapel', 'The basin is draining. Climb to the gatekeepers’ chapel and find the signed order.')
      break
    case 4:
      if (has('court-parley') || save.encounters['radan-court']?.outcome === 'yielded' || save.encounters['radan-court']?.outcome === 'released')
        return goal('claimant-packet', 'Radan has stood aside. Recover the claimant’s sealed packet on the court balcony.')
      if (save.encounters['radan-court']?.outcome === 'fallen' || has('captain-2'))
        return goal('claimant-packet', 'The court is clear. Recover the sealed packet on the balcony.')
      break
    case 5:
      if (has('brake-latch')) return goal('arrest-hammer', 'The latch is broken. Reach the arresting lever and set the flood brake.')
      if (has('tower-warning')) return goal('reach-brake', 'The watch has tested the hammer. Reach the high gantry and set the flood brake.')
  }
  return goal(`district-${save.area}`, areas[save.area].objective)
}
