import type { Point } from '../../shared/types'
import type { ChestConfig } from '../Statics/StaticObject/types'

export type CellObjectKind = 'static' | 'playerSpawn' | 'aiSpawn'

// A player spawn is a "pseudo-object" in a cell, not a separate field entity.
export type CellObject =
  | { kind: 'static'; name: string; chest?: ChestConfig; fireLevel?: 1 | 2 | 3; fuseRounds?: number }
  | { kind: 'playerSpawn' | 'aiSpawn'; name: string }

export interface FieldCell extends Point {
  objects: CellObject[]
}

export interface FieldConfig {
  id: string
  grid: { columns: number; rows: number }
  background: { src: string; width: number; height: number }
  gridOffset: Point
  // Non-empty cells only (0-based); the order of spawns defines the turn order.
  cells: FieldCell[]
}
