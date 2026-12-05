import type { BulletConfig } from '../Animation/types'
import type { ItemData, ItemReactions, ItemType, WeaponStats } from './types'

export default abstract class Item {
  abstract readonly type: ItemType
  name: string
  displayName: string
  image: string
  stats: WeaponStats
  bullet: BulletConfig
  reactions: ItemReactions
  currentCharges: number

  constructor({
    name,
    displayName,
    image,
    stats,
    bullet,
    reactions,
    currentCharges,
  }: ItemData) {
    this.name = name
    this.displayName = displayName
    this.image = image
    this.stats = stats
    this.bullet = bullet
    this.reactions = reactions
    this.currentCharges = Math.min(
      currentCharges ?? stats.maxCharges,
      stats.maxCharges,
    )
  }

  get canShoot(): boolean {
    return this.currentCharges > 0
  }

  spendCharge(): void {
    this.currentCharges = Math.max(0, this.currentCharges - 1)
  }

  refillCharges(): void {
    this.currentCharges = this.stats.maxCharges
  }

  // Inclusive integer in [minDamage, maxDamage].
  rollDamage(random: () => number = Math.random): number {
    const { minDamage, maxDamage } = this.stats
    return minDamage + Math.floor(random() * (maxDamage - minDamage + 1))
  }

  toJSON(): ItemData {
    return {
      name: this.name,
      displayName: this.displayName,
      image: this.image,
      type: this.type,
      stats: this.stats,
      bullet: this.bullet,
      reactions: this.reactions,
      currentCharges: this.currentCharges,
    }
  }
}
