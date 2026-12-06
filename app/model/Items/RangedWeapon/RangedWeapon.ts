import Weapon from '../Weapon/Weapon'
import getTargetsInRange from '../Item/getTargetsInRange'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'

export default abstract class RangedWeapon extends Weapon {
  getTargets(context: ItemTargetingContext): ShotTarget[] {
    return getTargetsInRange(context, this.stats)
  }

  rollBodyPart(
    distance: number,
    random: () => number = Math.random,
  ) {
    const missWeight =
      Math.max(0, distance - (this.stats.accurateDistance ?? 0)) *
      (this.stats.missesPerCell ?? 0)
    const hitWeight = this.getBodyPartHitWeight()
    const roll = random() * (hitWeight + missWeight)
    if (roll >= hitWeight) return null

    return this.getBodyPartForRoll(roll)
  }
}
