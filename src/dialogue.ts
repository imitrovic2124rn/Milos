import type { Person } from './people'

export type Speaker = Person | 'milos'
export interface Replica { id: string; subtitle: string; speaker: Speaker }
export interface SpeakingPose { speaker: Speaker; x: number; time: number }

const credited: Record<string, Speaker> = {
  Ferryman: 'ferryman', Iven: 'iven', Ena: 'ena', 'Sister Ena': 'ena', Mara: 'mara',
  Radan: 'radan', Branik: 'branik', Sava: 'sava', Olan: 'olan', Tender: 'tender', 'Miloš': 'milos',
}

// The visible script supplies the words and the attribution. World narration remains silent.
export function replicas(id: string, script: string): Replica[] {
  const lines: Replica[] = []
  script.split('\n\n').forEach((subtitle, index) => {
    const colon = subtitle.indexOf(': ')
    const credit = subtitle.slice(0, colon)
    if (colon < 1 || !Object.hasOwn(credited, credit)) return
    lines.push({ id: `${id}/${index}`, subtitle, speaker: credited[credit] })
  })
  return lines
}
