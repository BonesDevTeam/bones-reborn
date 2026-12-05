import type { PlayerSlot } from '../../model/Player/types'
import type { StaticSlot } from '../../model/StaticObject/types'

export type MoveBlockReason =
  | 'noPoints'
  | 'edge'
  | 'player'
  | 'static'
  | 'busy'

export interface ShotTarget {
  position: { x: number; y: number }
  // What the shot hits; selects the item reaction. Only statics are targets for now.
  kind: 'static' | 'player'
  minDamage: number
  maxDamage: number
}

export interface GameState {
  players: PlayerSlot[]
  statics: StaticSlot[]
  currentPlayerIndex: number
  // Index into the current player's inventory; null when no item is selected.
  activeItemIndex: number | null
  // True while a shot animation plays; input is ignored.
  isBusy: boolean
  fieldSize: { columns: number; rows: number } | null
}
