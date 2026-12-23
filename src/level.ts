export interface Stone {
  x: number
  y: number
  w: number
  h: number
  kind?: 'beam' | 'step' | 'wall'
  oneWay?: boolean
  traversal?: 'vault' | 'slide' | 'kick'
  kickLane?: string
}

export interface TraversalChain { throughBoards?:boolean; id: string; x: number; bottom: number; top: number }
export const shaftChains: readonly TraversalChain[] = [
  { id: 'shaft-west', x: 57.55, bottom: -4.21, top: -.65 },
  { id: 'shaft-return', x: 66.31, bottom: -10.92, top: -6.77 },
  { id: 'hall-scaffold', x: 80.15, bottom: -10.92, top: -5.65 },
]

export const gate: Stone = { x: 62.6, y: 0, w: 0.85, h: 5.4, kind: 'wall' }
export const lever = { x: 123, y: 0 }
export const bell = { x: 149, y: 1.2 }
export const wayshrine = { x: 76, y: -11 }
export const salve = { x: 45, y: -6.9 }

export const stones: Stone[] = [
  { x: -5, y: -4, w: 16, h: 4 },
  { x: 13.8, y: -4.6, w: 7, h: 4.2 },
  { x: 23.4, y: -3.1, w: 5.6, h: 3.85, kind: 'beam' },
  { x: 31.5, y: -4, w: 17.5, h: 4 },
  { x: 49, y: -1.05, w: 5.5, h: 1.05, kind: 'beam' },
  { x: 61, y: -1.15, w: 45, h: 1.15, kind: 'beam' },
  { x: 106, y: -0.8, w: 9.7, h: 0.8, kind: 'beam' },
  { x: 61, y: 5.4, w: 43, h: 1.2, kind: 'beam' },
  { x: -6, y: -4, w: 1, h: 18, kind: 'wall' },
  { x: 43, y: -8, w: 9, h: 1.1, kind: 'beam' },
  { x: 42, y: -8, w: 1, h: 4.2, kind: 'wall' },
  { x: 51, y: -14, w: 3, h: 6, kind: 'wall' },
  { x: 52, y: -5.1, w: 7, h: 0.85, kind: 'beam' },
  { x: 58.5, y: -1.96, w: 1.8, h: 0.42, kind: 'beam', oneWay: true },
  { x: 59, y: -7.8, w: 6.7, h: 1.05, kind: 'beam' },
  { x: 54, y: -14, w: 64, h: 3 },
  { x: 68, y: -5.7, w: 4.7, h: 0.8, kind: 'beam' },
  { x: 71, y: -8.3, w: 5, h: 0.8, kind: 'beam' },
  { x: 83, y: -5.8, w: 9, h: 0.8, kind: 'beam' },
  { x: 97, y: -6.4, w: 6, h: 0.75, kind: 'beam' },
  { x: 107, y: -11, w: 11, h: 1.9, kind: 'step' },
  { x: 110.5, y: -9.1, w: 9, h: 2, kind: 'step' },
  { x: 114, y: -7.1, w: 7, h: 2, kind: 'step' },
  { x: 117.5, y: -5.1, w: 6, h: 2.1, kind: 'step' },
  { x: 120, y: -3, w: 5, h: 1.45, kind: 'step' },
  { x: 122, y: -1.55, w: 34, h: 1.55 },
  { x: 130, y: -0.2, w: 8, h: 0.8, kind: 'step' },
  { x: 138, y: -0.2, w: 17, h: 1.4, kind: 'step' },
  { x: 16.38, y: -.4, w: .58, h: .62, kind: 'step', traversal: 'vault' },
  { x: 26, y: 2.03, w: 1.32, h: .48, kind: 'beam', traversal: 'slide' },
  { x: 75.65, y: -7.5, w: .68, h: 3.45, kind: 'wall', traversal: 'kick' },
  { x: 37.85, y: 2.1, w: 4, h: .35, kind: 'beam', oneWay: true },
  { x: 77, y: -7.85, w: 6.5, h: .42, kind: 'beam', oneWay: true },
  { x: 91.5, y: -5.28, w: 8.8, h: .43, kind: 'beam', oneWay: true },
  { x: 155, y: 0, w: 2, h: 15, kind: 'wall' },
]
export const enemySpawns = [
  { type: 'warden', x: 43, y: 0, min: 33, max: 53 },
  { type: 'spear', x: 88, y: -11, min: 79, max: 95 },
  { type: 'warden', x: 101, y: -11, min: 95, max: 106 },
] as const

export function zone(x: number, y: number) {
  if (x < 55 && y > -5) return 0
  if (x < 77 && (x < 62 || y < -1.6)) return 1
  return 2
}

export const rooms = ['The Broken Approach', 'The Chain Shaft', 'The Gate Hall']
