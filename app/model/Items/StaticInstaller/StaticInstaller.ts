import Item from '../Item/Item'
import type { Point } from '../../../shared/types'
import type { StaticInstallerItemData, StaticInstallerItemType } from '../Item/types'
import type { StaticType } from '../../Statics/StaticObject/types'

export default abstract class StaticInstaller extends Item {
  abstract readonly type: StaticInstallerItemType
  abstract readonly staticType: StaticType
  abstract readonly staticName: string
  abstract readonly placementOffsets: readonly Point[]
  readonly blockedStaticTypes: readonly StaticType[] = []

  toJSON(): StaticInstallerItemData {
    return {
      ...this.toBaseData(),
      type: this.type,
    }
  }
}
