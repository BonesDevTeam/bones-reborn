import MeleeWeapon from '../MeleeWeapon/MeleeWeapon'
import getTargetsInRange from '../Item/getTargetsInRange'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'

export default class Cleaver extends MeleeWeapon {
  readonly type = 'cleaver'

  getTargets(context: ItemTargetingContext): ShotTarget[] {
    return getTargetsInRange(context, this.stats, 1, false)
  }
}
