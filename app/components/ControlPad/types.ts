import type { Point } from '../../shared/types'

export type Direction = 'up' | 'right' | 'down' | 'left'

export interface DirectionConfig {
  label: string
  delta: Point
}

export interface ControlPadProps {
  movePoints: string
}
