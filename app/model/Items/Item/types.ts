import type { BulletConfig, ReactionConfig } from '../../Animation/types'
import type { BodyPart } from '../../Characters/Player/types'
import type { Point } from '../../../shared/types'

export type ItemType = 'cleaver' | 'pistol' | 'rifle'

export interface WeaponStats {
  radius: number
  minDamage: number
  maxDamage: number
  maxCharges: number
  // Action points spent per use.
  useCost: number
  playerDamage: number
  bodyPartWeights: Record<BodyPart, number>
  missesPerCell?: number
  accurateDistance?: number
  reload: number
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
  stats: WeaponStats
  bullet?: BulletConfig
  reactions: ItemReactions
  currentCharges?: number
}
