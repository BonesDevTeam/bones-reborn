import type { BulletConfig, ReactionConfig } from '../Animation/types'

export type ItemType = 'pistol'

export interface WeaponStats {
  radius: number
  minDamage: number
  maxDamage: number
  maxCharges: number
  // Action points spent per use.
  useCost: number
  accurateDistance: number
  reload: number
}

// Reaction depends on what the shot hits.
export interface ItemReactions {
  static: ReactionConfig
  player: ReactionConfig
}

export interface ItemData {
  name: string
  displayName: string
  image: string
  type: ItemType
  stats: WeaponStats
  bullet: BulletConfig
  reactions: ItemReactions
  currentCharges?: number
}
