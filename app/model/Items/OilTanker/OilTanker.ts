import StaticInstaller from '../StaticInstaller/StaticInstaller'
import type { OilTankerItemData } from '../Item/types'
import type { Point } from '../../../shared/types'
import type { StaticType } from '../../Statics/StaticObject/types'

export default class OilTanker extends StaticInstaller {
  static readonly SPLASH_RADIUS = 1
  readonly type = 'oilTanker'
  readonly staticType = 'oil'
  readonly staticName = 'oil'
  readonly placementOffsets: readonly Point[] = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ]
  readonly blockedStaticTypes: readonly StaticType[] = ['stairs']

  constructor(data: OilTankerItemData) {
    super(data)
  }

  toJSON(): OilTankerItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
    }
  }
}
