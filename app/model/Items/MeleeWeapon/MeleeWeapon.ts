import Weapon from '../Weapon/Weapon'
import getTargetsInRange from '../Item/getTargetsInRange'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'

export default abstract class MeleeWeapon extends Weapon {
  getTargets(context: ItemTargetingContext): ShotTarget[] {
    return getTargetsInRange(context, this.stats, 1)
  }
}
