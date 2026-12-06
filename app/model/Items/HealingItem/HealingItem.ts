import Item from '../Item/Item'
import type { HealingItemData, HealingItemStats } from '../Item/types'

export default abstract class HealingItem extends Item {
  declare stats: HealingItemStats

  constructor(data: HealingItemData) {
    super(data)
  }
}
