import type { BulletConfig, ReactionConfig } from '../../Animation/types'
import type { BodyPart } from '../../Characters/Player/types'
import type { Point } from '../../../shared/types'
import type { StaticType } from '../../Statics/StaticObject/types'

export type ItemType =
  | 'floorMop'
  | 'rocketLauncher'
  | 'razeGun'
  | 'hammer'
  | 'fireGun'
  | 'matches'
  | 'armor'
  | 'chicken'
  | 'cleaver'
  | 'coreThrower'
  | 'map'
  | 'medkit'
  | 'mineInstaller'
  | 'oilTanker'
  | 'pistol'
  | 'rifle'
  | 'rumBottle'
export type StaticInstallerItemType =
  | 'fireGun'
  | 'matches'
  | 'coreThrower'
  | 'mineInstaller'
  | 'oilTanker'
export type MovementRestorerItemType = 'chicken'
export type ArmorItemType = 'armor'
export type WeaponItemType = Exclude<
  ItemType,
  | 'floorMop'
  | 'armor'
  | 'map'
  | 'medkit'
  | 'oilTanker'
  | StaticInstallerItemType
  | MovementRestorerItemType
>

export interface ItemStats {
  pushDistance?: number
  cleanable?: { type: StaticType; destroyedOnly?: boolean }[]
  maxCharges: number
  // Action points spent per use.
  useCost: number
  // Maximum charges for the whole game, when limited.
  chargesPerGame?: number
  healValue?: number
  restoreMovePoints?: number
  radius?: number
  minDamage?: number
  maxDamage?: number
  playerDamage?: number
  bodyPartWeights?: Record<BodyPart, number>
  missesPerCell?: number
  accurateDistance?: number
  durability?: number
}

export interface ItemInfoStats extends ItemStats {
  protectedParts?: readonly BodyPart[]
  repair?: { min: number; max: number }
  missChance?: number
  buildsSmallBox?: boolean
  patchesHoles?: boolean
  blastDiameter?: number
  penetrationRange?: number
}

export interface ArmorItemStats extends ItemStats {
  durability: number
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

export interface MovementRestorerStats extends ItemStats {
  restoreMovePoints: number
}

// Reaction depends on what the shot hits.
export interface ItemReactions {
  static: ReactionConfig
  player: ReactionConfig
  miss: ReactionConfig
}

export interface ShotTarget {
  mopAction?: 'clean' | 'push'
  work?: 'boards' | 'box' | 'repair' | 'patch'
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
    blocksShots: boolean
    isFire?: boolean
    currentHp?: number
  }[]
}

export interface ItemDataBase {
  name: string
  displayName: string
  description?: string
  image: string
  stats: ItemStats
  bullet?: BulletConfig
  reactions?: ItemReactions
  currentCharges?: number
  // Remaining charges for the whole game, when limited.
  chargesPerGame?: number
}

export interface WeaponItemData extends Omit<ItemDataBase, 'stats' | 'reactions'> {
  type: WeaponItemType
  stats: WeaponStats
  reactions: ItemReactions
}

export interface HealingItemData extends Omit<ItemDataBase, 'stats'> {
  type: 'medkit'
  stats: HealingItemStats
}

export interface MovementRestorerItemData extends Omit<ItemDataBase, 'stats'> {
  type: MovementRestorerItemType
  stats: MovementRestorerStats
}

export interface ArmorItemData extends Omit<ItemDataBase, 'stats'> {
  type: ArmorItemType
  bodyParts: BodyPart[]
  stats: ArmorItemStats
}

export interface MapItemData extends ItemDataBase {
  type: 'map'
}

export interface OilTankerItemData extends StaticInstallerItemData {
  type: 'oilTanker'
}

export interface StaticInstallerItemData extends ItemDataBase {
  type: StaticInstallerItemType
}

export type ItemData =
  | (ItemDataBase & { type: 'floorMop' })
  | WeaponItemData
  | HealingItemData
  | MovementRestorerItemData
  | ArmorItemData
  | MapItemData
  | OilTankerItemData
  | StaticInstallerItemData
