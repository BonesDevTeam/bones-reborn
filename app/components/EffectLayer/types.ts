import type { Animation } from '../../game-engine/types'
import type { FieldConfig } from '../../model/Field/types'
import type { View } from '../../shared/types'

export interface ShotEffect extends Animation {
  playbackRate?: () => number
  events?: Array<NonNullable<Animation['events']>[number] & { apply?: () => void }>
  onImpact: () => void
  onDone: () => void
}

export interface EffectLayerProps {
  config: FieldConfig
  view: View
  effect: ShotEffect | null
  isRotated?: boolean
}
