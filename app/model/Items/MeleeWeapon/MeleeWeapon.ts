import Item from '../Item/Item'
import getTargetsInRange from '../Item/getTargetsInRange'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'

export default abstract class MeleeWeapon extends Item {
  getTargets(context: ItemTargetingContext): ShotTarget[] {
    return getTargetsInRange(context, this.stats, 1)
  }
}
