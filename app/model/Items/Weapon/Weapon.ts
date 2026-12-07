import Item from '../Item/Item'
import type { BodyPart } from '../../Characters/Player/types'
import type {
  ItemTargetingContext,
  ItemReactions,
  ShotTarget,
  WeaponItemType,
  WeaponItemData,
  WeaponStats,
} from '../Item/types'
import {
  getBodyPartForRoll,
  getBodyPartHitWeight,
  rollBodyPartByWeight,
} from './bodyPartRoll'

export default abstract class Weapon extends Item {
  abstract readonly type: WeaponItemType
  declare stats: WeaponStats
  declare reactions: ItemReactions

  abstract getTargets(context: ItemTargetingContext): ShotTarget[]

  constructor(data: WeaponItemData) {
    super(data)
  }

  toJSON(): WeaponItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
      stats: this.stats,
      reactions: this.reactions,
    }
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
    return rollBodyPartByWeight(this.stats.bodyPartWeights, random)
  }

  protected getBodyPartHitWeight(): number {
    return getBodyPartHitWeight(this.stats.bodyPartWeights)
  }

  protected getBodyPartForRoll(roll: number): BodyPart | null {
    return getBodyPartForRoll(this.stats.bodyPartWeights, roll)
  }
}
