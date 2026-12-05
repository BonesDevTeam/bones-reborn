import type { Point } from '../../shared/types'

export type StaticType = 'box'

export interface StaticApiData {
  name: string
  type: StaticType
  images: Record<string, string>
  stats: { hp: number }
}

export interface StaticData {
  name: string
  type: StaticType
  images: Record<string, string>
  maxHp: number
  currentHp?: number
}

export interface StaticSlot {
  data: StaticData
  position: Point
}
