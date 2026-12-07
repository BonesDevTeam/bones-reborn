import StaticInstaller from '../StaticInstaller/StaticInstaller'
import type { Point } from '../../../shared/types'
import type { StaticType } from '../../Statics/StaticObject/types'

export default class MineInstaller extends StaticInstaller {
  readonly staticType = 'mine'
  readonly staticName = 'mine'
  readonly placementOffsets: readonly Point[] = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ]
  readonly blockedStaticTypes: readonly StaticType[] = [
    'mine',
    'stairs',
  ]

  readonly type = 'mineInstaller'
}
