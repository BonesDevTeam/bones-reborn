import Item from '../Item/Item'
import type {
  MovementRestorerItemData,
  MovementRestorerItemType,
  MovementRestorerStats,
} from '../Item/types'

export default abstract class MovementRestorer extends Item {
  abstract readonly type: MovementRestorerItemType
  declare stats: MovementRestorerStats

  constructor(data: MovementRestorerItemData) {
    super(data)
  }

  toJSON(): MovementRestorerItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
      stats: this.stats,
    }
  }
}
