import type { Point } from '../../../shared/types'

export type StaticType = 'box' | 'stairs' | 'barrel' | 'boxes' | 'mine'
export type DamagedStaticState = 'full' | 'half' | 'zero'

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
}

export interface StaticSlot {
  data: StaticData
  position: Point
}
