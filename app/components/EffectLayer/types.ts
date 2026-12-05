import type { BulletConfig, ReactionConfig } from '../../model/Animation/types'
import type { FieldConfig } from '../../model/Field/types'
import type { Point, View } from '../../shared/types'

export interface ShotEffect {
  from: Point
  to: Point
  bullet: BulletConfig
  reaction: ReactionConfig
  // Called when the bullet reaches the target and the reaction starts.
  onImpact: () => void
  onDone: () => void
}

export interface EffectLayerProps {
  config: FieldConfig
  view: View
  effect: ShotEffect | null
}
