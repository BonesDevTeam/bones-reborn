import StaticInstaller from '../StaticInstaller/StaticInstaller'
import type { Point } from '../../../shared/types'
import type { StaticType } from '../../Statics/StaticObject/types'
import type { StaticInstallerItemData } from '../Item/types'

export default class CoreThrower extends StaticInstaller {
  readonly type = 'coreThrower'
  readonly staticType = 'core'
  readonly staticName = 'core'
  readonly placementOffsets: readonly Point[] = Array.from(
    { length: 49 },
    (_, index) => ({
      x: (index % 7) - 3,
      y: Math.floor(index / 7) - 3,
    }),
  ).filter(({ x, y }) => {
    const distance = Math.abs(x) + Math.abs(y)
    return distance > 0 && distance <= 3
  })
  readonly blockedStaticTypes: readonly StaticType[] = [
    'barrel',
    'box',
    'boxes',
    'chest',
    'core',
    'mine',
    'stairs',
  ]

  constructor(data: StaticInstallerItemData) {
    super(data)
  }
}
