import StaticInstaller from '../StaticInstaller/StaticInstaller'
import type { OilTankerItemData } from '../Item/types'
import type { Point } from '../../../shared/types'

export default class OilTanker extends StaticInstaller {
  static readonly RANGE = 4
  static readonly DROPS = 5
  readonly type = 'oilTanker'
  readonly staticType = 'oil'
  readonly staticName = 'oil'
  readonly placementOffsets: readonly Point[] = [
    { x: 0, y: -OilTanker.RANGE },
    { x: OilTanker.RANGE, y: 0 },
    { x: 0, y: OilTanker.RANGE },
    { x: -OilTanker.RANGE, y: 0 },
  ]

  toJSON(): OilTankerItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
    }
  }
}
