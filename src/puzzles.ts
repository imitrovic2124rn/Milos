import type { Puzzle } from './campaign'

export function turn(puzzle: Puzzle, position: number, control: string) {
  if (position >= puzzle.steps.length) return { status: 'complete', next: position } as const
  if (control !== puzzle.steps[position]) return { status: 'reset', next: 0 } as const
  const next = position + 1
  return { status: next === puzzle.steps.length ? 'complete' : 'advance', next } as const
}
