import type { Point } from '../../shared/types'
import type { PlayerData } from '../../model/Characters/Player/types'
import type { StaticData } from '../../model/Statics/StaticObject/types'

export type MapInspection =
  | { kind: 'player'; data: PlayerData; position: Point }
  | { kind: 'static'; data: StaticData; position: Point }

export interface MapInfoProps {
  info: MapInspection | null
  onClose: () => void
}
