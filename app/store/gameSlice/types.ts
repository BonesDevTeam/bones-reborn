import type { PlayerSlot } from '../../model/Player/types'
import type { StaticSlot } from '../../model/StaticObject/types'

export type MoveBlockReason = 'noPoints' | 'edge' | 'player' | 'static'

export interface GameState {
  players: PlayerSlot[]
  statics: StaticSlot[]
  currentPlayerIndex: number
  fieldSize: { columns: number; rows: number } | null
}
