import type { Point } from '../../../shared/types'

export type StaticType =
  | 'water'
  | 'waterHole'
  | 'ratsNest'
  | 'boards'
  | 'powerStation'
  | 'fire'
  | 'box'
  | 'stairs'
  | 'barrel'
  | 'boxes'
  | 'mine'
  | 'chest'
  | 'core'
  | 'oil'
export type DamagedStaticState = 'full' | 'half' | 'zero'

export type ChestConfig =
  | {
      mode: 'random'
      itemCount: number
      possibleItems: string[]
      canInspect: boolean
    }
  | {
      mode: 'fixed'
      replenish?: boolean
      items: string[]
      canInspect: boolean
    }

export type ChestData = ChestConfig & {
  remainingItems: string[]
}

export interface StaticApiData {
  name: string
  displayName: string
  type: StaticType
  description?: string
  images: Record<string, string>
  size?: number
  stats: { hp?: number; movementPenalty: number }
}

export interface StaticData {
  waterPool?: number
  waterCapacity?: number
  fireLevel?: number
  unfueledRounds?: number
  name: string
  displayName: string
  type: StaticType
  description?: string
  images: Record<string, string>
  size?: number
  maxHp?: number
  movementPenalty: number
  currentHp?: number
  chest?: ChestData
  fuseTurnsRemaining?: number
}

export interface StaticSlot {
  // Stable player slot for this game. Map objects have no owner.
  ownerIndex?: number
  data: StaticData
  position: Point
}
