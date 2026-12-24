import type { BulletConfig, ReactionConfig } from '../model/Animation/types'
import type { BodyPart } from '../model/Characters/Player/types'
import type { GameState } from '../store/gameSlice/types'
import type { Point } from '../shared/types'

export interface PvpSettings {
  variant: 'king' | 'treasure'
  lives: number
  rounds: number
  chestCount: number
  nestCount: number
  fieldId: string
  botCount: number
  turnsBeforeCataclysm: number
  seed: number
  layout?: string
}

export interface Animation {
  ambient?: boolean
  flood?: boolean
  coreFlight?: boolean
  impactHits?: { position: Point; part: BodyPart }[]
  events?: {
    at: number
    position: Point
    reaction?: ReactionConfig
    hitBodyPart?: BodyPart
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
}

export type Command = {
  op: 'move' | 'end' | 'shoot' | 'install' | 'select' | 'equip' | 'discard' |
    'heal' | 'restore' | 'teleport' | 'chest' | 'stomp'
  x?: number
  y?: number
  index?: number | null
  part?: string
}

export interface Transition {
  game: GameState
  shot?: Animation
  stairs?: { playerIndex: number; from: Point; to: Point }
  // Optional intermediate frames for local playback. Never sent as game snapshots.
  stages?: GameState[]
}
