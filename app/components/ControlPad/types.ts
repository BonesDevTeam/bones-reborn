import type { Point } from '../../shared/types'
import type { StaticType } from '../../model/Statics/StaticObject/types'
import type { ShotTarget } from '../../store/gameSlice/types'

export type Direction = 'up' | 'right' | 'down' | 'left'

export interface DirectionConfig {
  label: string
  delta: Point
}

export interface ControlPadProps {
  movePoints: string
  isRotated: boolean
  // Called when an arrow is pressed while an item is active.
  onShoot: (target: ShotTarget) => void
  onInstallStatic: (position: Point, staticType: StaticType) => void
  onTeleport: (delta: Point, entrance: Point, destination: Point) => void
}
