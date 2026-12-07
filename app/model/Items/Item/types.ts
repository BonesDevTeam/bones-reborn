import type { BulletConfig, ReactionConfig } from '../../Animation/types'
import type { BodyPart } from '../../Characters/Player/types'
import type { Point } from '../../../shared/types'

export type ItemType = 'cleaver' | 'medkit' | 'pistol' | 'rifle'
export type WeaponItemType = Exclude<ItemType, 'medkit'>

export interface ItemStats {
  maxCharges: number
  // Action points spent per use.
  useCost: number
  // Maximum charges for the whole game, when limited.
  chargesPerGame?: number
  healValue?: number
  radius?: number
  minDamage?: number
  maxDamage?: number
  playerDamage?: number
  bodyPartWeights?: Record<BodyPart, number>
  missesPerCell?: number
  accurateDistance?: number
}

export interface WeaponStats extends ItemStats {
  radius: number
  minDamage: number
  maxDamage: number
  playerDamage: number
  bodyPartWeights: Record<BodyPart, number>
}

export interface HealingItemStats extends ItemStats {
  healValue: number
  chargesPerGame: number
}

// Reaction depends on what the shot hits.
export interface ItemReactions {
  static: ReactionConfig
  player: ReactionConfig
  miss: ReactionConfig
}

export interface ShotTarget {
  position: Point
  kind: 'static' | 'player'
  minDamage: number
  maxDamage: number
}

export interface ItemTargetingContext {
  origin: Point
  fieldSize: { columns: number; rows: number }
  players: readonly {
    position: Point
    lives: number
    isRespawning?: boolean
    isCurrentPlayer: boolean
    isOpponent?: boolean
  }[]
  statics: readonly {
    position: Point
    isPassable: boolean
  }[]
}

export interface ItemData {
  name: string
  displayName: string
  description?: string
  image: string
  type: ItemType
  stats: ItemStats
  bullet?: BulletConfig
  reactions?: ItemReactions
  currentCharges?: number
  // Remaining charges for the whole game, when limited.
  chargesPerGame?: number
}

export interface WeaponItemData extends Omit<ItemData, 'type' | 'stats'> {
  type: WeaponItemType
  stats: WeaponStats
  reactions: ItemReactions
}

export interface HealingItemData extends Omit<ItemData, 'type' | 'stats' | 'bullet'> {
  type: 'medkit'
  stats: HealingItemStats
}
