import type { FieldConfig } from '../../model/Field/types'
import type { View } from '../../shared/types'

export interface Sprite {
  src: string
  position: { x: number; y: number }
  highlighted?: boolean
}

export interface SpriteLayerProps {
  config: FieldConfig
  sprites: Sprite[]
  view: View
  className: string
  label: string
}
