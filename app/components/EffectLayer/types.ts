import type { BulletConfig, ReactionConfig } from '../../model/Animation/types'
import type { BodyPart } from '../../model/Characters/Player/types'
import type { FieldConfig } from '../../model/Field/types'
import type { Point, View } from '../../shared/types'

export interface ShotEffect {
  playbackRate?: () => number
  flood?: boolean
  coreFlight?: boolean
  impactHits?: { position: Point; part: BodyPart }[]
  events?: {
    at: number
    position: Point
    reaction?: ReactionConfig
    hitBodyPart?: BodyPart
    apply?: () => void
  }[]
  from: Point
  to: Point
  flightPath?: Point[]
  volleyPaths?: Point[][]
  extraBulletTargets?: Point[]
  bounce?: boolean
  arcHeight?: number
  reactionCenters?: Point[]
  bullet?: BulletConfig
  reaction: ReactionConfig
  hitBodyPart?: BodyPart | null
  // Called when the attack reaches the target and the reaction starts.
  onImpact: () => void
  onDone: () => void
}

export interface EffectLayerProps {
  config: FieldConfig
  view: View
  effect: ShotEffect | null
  isRotated?: boolean
}
