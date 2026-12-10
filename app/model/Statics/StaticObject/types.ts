import type { Point } from '../../../shared/types'

export type StaticType = 'box' | 'stairs' | 'barrel' | 'boxes' | 'mine' | 'chest'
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
}

export interface StaticSlot {
  data: StaticData
  position: Point
}
