import type { Point } from '../../../shared/types'
import type { ItemData } from '../../Items/Item/types'

export type BodyPart = 'head' | 'body' | 'arms' | 'legs'

export type BodyPartHp = Record<BodyPart, number>

export interface EquippedArmorData {
  name: string
  bodyParts: BodyPart[]
  durability: number
}

export interface PlayerApiData {
  name: string
  displayName: string
  description?: string
  image: string
  stats: { movePoints: number }
  // Item names the player has at respawn.
  startingInventory: string[]
}

export interface PlayerData {
  name: string
  displayName: string
  description?: string
  image: string
  maxMovePoints: number
  currentMovePoints?: number
  inventory: ItemData[]
  bodyPartHp: BodyPartHp
  armor?: EquippedArmorData[]
  lives: number
  unlimitedLives?: boolean
}

export interface PlayerSlot {
  nextDrownRound?: number
  rat?: { nest: string; carriers?: number[] }
  data: PlayerData
  position: Point
  spawnPosition?: Point
  controller?: 'human' | 'ai'
  // A killed player with lives remaining stays off the field until their next turn.
  isRespawning?: boolean
}
