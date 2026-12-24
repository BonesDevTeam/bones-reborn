import type { FieldConfig } from '../../model/Field/types'
import type { Point, View } from '../../shared/types'
import type { IceGlide } from '../../store/iceGlide'

export interface SpriteTeleportAnimation {
  id: number
  from: Point
  to: Point
  startedAt: number
  phaseDuration: number
  onRise: () => void
  onComplete: () => void
}

export interface Sprite {
  controlZone?: { minRange: number; maxRange: number }
  water?: Record<string, string>
  ice?: Record<string, string>
  turns?: number
  powerStation?: boolean
  fire?: number
  src?: string
  position: { x: number; y: number }
  size?: number
  highlighted?: boolean
  hostile?: boolean
  opponent?: boolean
  activeTurn?: boolean
  interactable?: boolean
  placementMarker?: boolean
  // Marks a valid target; the expected-damage label is optional.
  target?: { label?: string }
  teleport?: SpriteTeleportAnimation
  glide?: IceGlide
}

export interface SpriteLayerProps {
  config: FieldConfig
  sprites: Sprite[]
  view: View
  isRotated?: boolean
  className: string
  label: string
}
