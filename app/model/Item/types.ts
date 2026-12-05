import type { BulletConfig, ReactionConfig } from '../Animation/types'
import type { BodyPart } from '../Player/types'

export type ItemType = 'pistol' | 'rifle'

export interface WeaponStats {
  radius: number
  minDamage: number
  maxDamage: number
  maxCharges: number
  // Action points spent per use.
  useCost: number
  playerDamage: number
  bodyPartWeights: Record<BodyPart, number>
  missesPerCell: number
  accurateDistance: number
  reload: number
}

// Reaction depends on what the shot hits.
export interface ItemReactions {
  static: ReactionConfig
  player: ReactionConfig
  miss: ReactionConfig
}

export interface ItemData {
  name: string
  displayName: string
  description?: string
  image: string
  type: ItemType
  stats: WeaponStats
  bullet: BulletConfig
  reactions: ItemReactions
  currentCharges?: number
}
