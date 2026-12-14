import DamagedStaticObject from '../StaticObject/DamagedStaticObject'
import type { StaticSlot } from '../StaticObject/types'

export default class PowerStation extends DamagedStaticObject {
  readonly type = 'powerStation'

  static countWorking(statics: readonly StaticSlot[]) {
    return statics.filter(({ data }) =>
      data.type === 'powerStation' && (data.currentHp ?? 0) > 0,
    ).length
  }
}
