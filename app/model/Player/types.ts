import type { Point } from '../../shared/types'
import type { ItemData } from '../Item/types'

export interface PlayerApiData {
  name: string
  displayName: string
  image: string
  stats: { movePoints: number }
  // Item names the player has at respawn.
  startingInventory: string[]
}

export interface PlayerData {
  name: string
  displayName: string
  image: string
  maxMovePoints: number
  currentMovePoints?: number
  inventory: ItemData[]
}

export interface PlayerSlot {
  data: PlayerData
  position: Point
}
