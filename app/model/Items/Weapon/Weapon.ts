import Item from '../Item/Item'
import type { BodyPart } from '../../Characters/Player/types'
import type {
  ItemTargetingContext,
  ItemReactions,
  ShotTarget,
  WeaponItemData,
  WeaponStats,
} from '../Item/types'

export default abstract class Weapon extends Item {
  declare stats: WeaponStats
  declare reactions: ItemReactions

  abstract getTargets(context: ItemTargetingContext): ShotTarget[]

  constructor(data: WeaponItemData) {
    super(data)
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
    for (const [bodyPart, weight] of Object.entries(
      this.stats.bodyPartWeights,
    ) as [BodyPart, number][]) {
      if (roll < weight) return bodyPart
      roll -= weight
    }

    return null
  }
}
