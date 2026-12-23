import type { Knowledge } from './campaign'
import { components, type Component, type Damage } from './equipment'

export const encounters = {
  branik: { area: 0, name: 'Ser Branik', component: 'shield', threshold: 2,
    offer: 'Branik lowers his sword. The March’s shield lies in pieces.',
    testimony: 'Branik: I guarded the notices when they came downriver. The dates had already been changed. Iven at the Tollworks hid a quay key from our sergeant. Tell him “the grain goes west.” He’ll know who sent you.',
    journal: 'Ser Branik claims the evacuation notices reached the March already backdated. His west-grain countersign may earn Iven’s trust.',
    corroboration: { folio: 0, note: 'Folio I establishes when the notices were copied. It gives no name for who changed the dates.' },
  },
  'radan-approach': { area: 0, name: 'Captain Radan', component: 'helmet', threshold: 2,
    offer: 'Radan plants his sword against the stones and raises an empty hand.',
  },
  'radan-court': { area: 4, name: 'Captain Radan', component: 'helmet', threshold: 2,
    offer: 'Radan lowers his sword. A fold of the claimant’s instructions shows above his belt.',
    testimony: 'Radan: I signed for the packet. I told myself its folded pages were military orders. The clerk crossed out “public copy” while I stood beside him. Look at the receipt in the fold. You needn’t take my word for it.',
    journal: 'Radan says he watched the clerk cancel a public copy. He says his receipt is in the packet.',
    corroboration: { folio: 4, note: 'Folio V contains Radan’s receipt and establishes what the claimant meant to withhold. It cannot establish what Radan understood before signing.' },
  },
} as const satisfies Record<string, { area: number; name: string; component: Component; threshold: number; offer: string;
  testimony?: string; journal?: string; corroboration?: { folio: number; note: string } }>

export type EncounterId = keyof typeof encounters
export type Outcome = 'yielded' | 'released' | 'fight' | 'fallen'
export interface EncounterRecord { outcome: Outcome; damage: Damage }
export type Encounters = Partial<Record<EncounterId, EncounterRecord>>
export const encounterIds = Object.keys(encounters) as EncounterId[]
export const testimonyKey = (id: EncounterId) => `${encounters[id].area}:testimony-${id}`
export const settled = (outcome?: Outcome) => outcome === 'yielded' || outcome === 'released' || outcome === 'fallen'

export function surrenderAt(id: EncounterId, health: number, broken: boolean, outcome?: Outcome) {
  return outcome === undefined && health <= encounters[id].threshold && (id === 'radan-approach' || broken)
}

export function nextOutcome(outcome: Outcome | undefined, event: 'yielded' | 'released' | 'fight' | 'fallen') {
  if (outcome === undefined && event !== 'fight' || outcome === 'yielded' && (event === 'released' || event === 'fight') ||
      outcome === 'fight' && event === 'fallen') return event
  return outcome
}

export function decodeEncounters(value: unknown, visits: number): Encounters {
  const records: Encounters = {}
  if (!value || typeof value !== 'object') return records
  for (const id of encounterIds) {
    const source = (value as Encounters)[id]
    if (!source || encounters[id].area > visits) continue
    if (source.outcome !== 'yielded' && source.outcome !== 'released' && source.outcome !== 'fallen' && source.outcome !== 'fight') continue
    if (id === 'radan-approach' && (source.outcome === 'fight' || source.outcome === 'fallen')) continue
    if (id === 'branik' && (source.outcome === 'yielded' || source.outcome === 'fight') && source.damage?.shield !== 3) continue
    if (id === 'radan-court' && (source.outcome === 'yielded' || source.outcome === 'fight') && source.damage?.helmet !== 3) continue
    const damage: Damage = {}
    for (const part of components) {
      const amount = source.damage?.[part]
      if (Number.isInteger(amount) && amount! >= 0 && amount! <= 3) damage[part] = amount
    }
    records[id] = { outcome: source.outcome, damage }
  }
  return records
}

export interface EvidenceOption {
  id: string
  label: string
  requires: readonly Knowledge[]
  flag: string
  response: string
  journal: string
  standDown?: EncounterId
}
