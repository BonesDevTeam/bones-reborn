import type { Point } from '../../shared/types'
import type { PlayerData } from '../../model/Characters/Player/types'
import type { StaticData } from '../../model/Statics/StaticObject/types'

export type MapInspection =
  | {
      kind: 'cell'
      players: PlayerData[]
      statics: StaticData[]
      position: Point
    }
  | { kind: 'player'; data: PlayerData; position: Point }
  | { kind: 'static'; data: StaticData[]; position: Point }

export type MapInfoObject =
  | { kind: 'player'; data: PlayerData }
  | { kind: 'static'; data: StaticData }

export interface MapInfoProps {
  info: MapInspection | null
  onClose: () => void
}
