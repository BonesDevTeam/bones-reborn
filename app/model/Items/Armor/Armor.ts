import Item from '../Item/Item'
import type { BodyPart } from '../../Characters/Player/types'
import type { ArmorItemData, ArmorItemStats } from '../Item/types'

export default class Armor extends Item {
  readonly type = 'armor'
  stats: ArmorItemStats
  bodyParts: BodyPart[]

  constructor(data: ArmorItemData) {
    super(data)
    this.stats = data.stats
    this.bodyParts = [...data.bodyParts]
  }

  get infoStats() {
    return { ...this.stats, protectedParts: this.bodyParts }
  }

  toJSON(): ArmorItemData {
    return {
      ...this.toBaseData(),
      stats: this.stats,
      type: this.type,
      bodyParts: this.bodyParts,
    }
  }
}
