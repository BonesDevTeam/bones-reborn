import Item from '../Item/Item'
import type {
  HealingItemData,
  HealingItemStats,
} from '../Item/types'

export default abstract class HealingItem extends Item {
  abstract readonly type: 'medkit'
  declare stats: HealingItemStats

  constructor(data: HealingItemData) {
    super(data)
  }

  toJSON(): HealingItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
      stats: this.stats,
    }
  }
}
