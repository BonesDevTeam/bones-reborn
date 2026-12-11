import Item from '../Item/Item'
import type { MapItemData } from '../Item/types'

export default class MapTeleport extends Item {
  readonly type = 'map' as const

  constructor(data: MapItemData) {
    super(data)
  }

  toJSON(): MapItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
    }
  }
}
