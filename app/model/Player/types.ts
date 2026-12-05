import type { Point } from '../../shared/types'

export interface PlayerApiData {
  name: string
  displayName: string
  image: string
  stats: { movePoints: number }
}

export interface PlayerData {
  name: string
  displayName: string
  image: string
  maxMovePoints: number
  currentMovePoints?: number
}

export interface PlayerSlot {
  data: PlayerData
  position: Point
}
