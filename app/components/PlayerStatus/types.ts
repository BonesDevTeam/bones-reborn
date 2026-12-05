import type { BodyPartHp } from '../../model/Player/types'
import type { Point } from '../../shared/types'

export interface PlayerStatusProps {
  displayName: string
  bodyPartHp: BodyPartHp
  lives: number
  position: Point
}
