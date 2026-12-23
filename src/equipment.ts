import { overheadMove, type Move } from './combat'

export const components = ['shield', 'spear', 'helmet'] as const
export type Component = typeof components[number]
export type Condition = 'intact' | 'damaged' | 'broken'
export type Damage = Partial<Record<Component, number>>
const integrity = 3

export function equipmentForce(kind:Move, weapon:import('./kit').Weapon) {
  if (weapon === 'sword' || weapon === 'spear') return overheadMove(kind) ? 1 : 0
  return kind === 'charge' ? 3 : overheadMove(kind) || weapon === 'hammer' ? 2 : 1
}

export class Equipment {
  private readonly damage: Damage = {}

  constructor(parts: readonly Component[]) {
    for (const part of parts) this.damage[part] = 0
  }

  condition(part: Component): Condition | undefined {
    const damage = this.damage[part]
    return damage === undefined ? undefined : damage === 0 ? 'intact' : damage === integrity ? 'broken' : 'damaged'
  }

  intact(part: Component) {
    const condition = this.condition(part)
    return condition !== undefined && condition !== 'broken'
  }

  hit(part: Component, kind: Move, weapon: import('./kit').Weapon = 'mace') {
    if (!this.intact(part)) return undefined
    const force = equipmentForce(kind, weapon)
    this.damage[part] = Math.min(integrity, this.damage[part]! + force)
    return this.condition(part)
  }

  snapshot(): Damage { return { ...this.damage } }

  restore(damage: Damage) {
    for (const part of components) {
      if (this.damage[part] !== undefined && damage[part] !== undefined) this.damage[part] = damage[part]
    }
  }
}
