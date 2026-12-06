import type { BulletConfig } from '../../Animation/types'
import type { BodyPart } from '../../Characters/Player/types'
import type {
  ItemData,
  ItemReactions,
  ItemTargetingContext,
  ItemType,
  ShotTarget,
  WeaponStats,
} from './types'

export default abstract class Item {
  abstract readonly type: ItemType
  name: string
  displayName: string
  description?: string
  image: string
  stats: WeaponStats
  bullet?: BulletConfig
  reactions: ItemReactions
  currentCharges: number

  abstract getTargets(context: ItemTargetingContext): ShotTarget[]

  constructor({
    name,
    displayName,
    description,
    image,
    stats,
    bullet,
    reactions,
    currentCharges,
  }: ItemData) {
    this.name = name
    this.displayName = displayName
    this.description = description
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

  rollBodyPart(
    _distance: number,
    random: () => number = Math.random,
  ): BodyPart | null {
    return this.getBodyPartForRoll(random() * this.getBodyPartHitWeight())
  }

  protected getBodyPartHitWeight(): number {
    return Object.values(this.stats.bodyPartWeights).reduce(
      (sum, weight) => sum + weight,
      0,
    )
  }

  protected getBodyPartForRoll(roll: number): BodyPart | null {
    const weights = this.stats.bodyPartWeights

    for (const [bodyPart, weight] of Object.entries(weights) as [
      BodyPart,
      number,
    ][]) {
      if (roll < weight) return bodyPart
      roll -= weight
    }

    return null
  }

  toJSON(): ItemData {
    return {
      name: this.name,
      displayName: this.displayName,
      description: this.description,
      image: this.image,
      type: this.type,
      stats: this.stats,
      bullet: this.bullet,
      reactions: this.reactions,
      currentCharges: this.currentCharges,
    }
  }
}
