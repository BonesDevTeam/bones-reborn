import type { Point } from '../../shared/types'

export type StaticType = 'box' | 'stairs'

export interface StaticApiData {
  name: string
  type: StaticType
  images: Record<string, string>
  stats: { hp?: number; movementPenalty: number }
}

export interface StaticData {
  name: string
  type: StaticType
  images: Record<string, string>
  maxHp?: number
  movementPenalty: number
  currentHp?: number
}

export interface StaticSlot {
  data: StaticData
  position: Point
}
