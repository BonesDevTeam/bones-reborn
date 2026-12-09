import RangedWeapon from '../RangedWeapon/RangedWeapon'

export default class RumBottle extends RangedWeapon {
  readonly type = 'rumBottle'

  get healValue(): number {
    if (this.stats.healValue === undefined) {
      throw new Error(`Item "${this.name}" must define a healing value.`)
    }
    return this.stats.healValue
  }
}
