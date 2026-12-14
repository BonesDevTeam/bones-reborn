import type { BulletConfig } from '../../Animation/types'
import type {
  ItemDataBase,
  ItemData,
  ItemReactions,
  ItemStats,
  ItemInfoStats,
  ItemType,
} from './types'

export default abstract class Item {
  abstract readonly type: ItemType
  name: string
  displayName: string
  description?: string
  image: string
  stats: ItemStats
  bullet?: BulletConfig
  reactions?: ItemReactions
  currentCharges: number
  chargesPerGame?: number

  constructor({
    name,
    displayName,
    description,
    image,
    stats,
    bullet,
    reactions,
    currentCharges,
    chargesPerGame,
  }: ItemData) {
    this.name = name
    this.displayName = displayName
    this.description = description
    this.image = image
    this.stats = stats
    this.bullet = bullet
    this.reactions = reactions
    this.chargesPerGame = chargesPerGame ?? stats.chargesPerGame
    const availableCharges = this.chargesPerGame ?? stats.maxCharges
    this.currentCharges = Math.min(
      currentCharges ?? availableCharges,
      stats.maxCharges,
      availableCharges,
    )
  }

  get infoStats(): ItemInfoStats {
    return this.stats
  }

  get canUse(): boolean {
    return this.currentCharges > 0 && (this.chargesPerGame ?? 1) > 0
  }

  spendCharge(): void {
    this.currentCharges = Math.max(0, this.currentCharges - 1)
    if (this.chargesPerGame !== undefined) {
      this.chargesPerGame = Math.max(0, this.chargesPerGame - 1)
    }
  }

  refillCharges(): void {
    this.currentCharges = Math.min(
      this.stats.maxCharges,
      this.chargesPerGame ?? this.stats.maxCharges,
    )
  }

  protected toBaseData(): ItemDataBase {
    return {
      name: this.name,
      displayName: this.displayName,
      description: this.description,
      image: this.image,
      stats: this.stats,
      bullet: this.bullet,
      reactions: this.reactions,
      currentCharges: this.currentCharges,
      chargesPerGame: this.chargesPerGame,
    }
  }

  abstract toJSON(): ItemData
}
