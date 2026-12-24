import type { Point } from '../../shared/types'
import type { PlayerData } from '../../model/Characters/Player/types'
import type { StaticData } from '../../model/Statics/StaticObject/types'
import type { ItemData } from '../../model/Items/Item/types'

export type MapInspection =
  | {
      kind: 'cell'
      moveCost: number | null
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
  ownName?: string
  doubloons?: number
  info: MapInspection | null
  itemTemplates: ReadonlyMap<string, ItemData>
  onClose: () => void
}
