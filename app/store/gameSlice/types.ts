import type { PlayerSlot } from '../../model/Characters/Player/types'
import type { StaticSlot } from '../../model/Statics/StaticObject/types'

export type { ShotTarget } from '../../model/Items/Item/types'

export type MoveBlockReason =
  | 'noPoints'
  | 'edge'
  | 'player'
  | 'static'
  | 'busy'
  | 'dead'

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
