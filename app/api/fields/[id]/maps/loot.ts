import type { CellObject } from '../../../../model/Field/types'
import mockItems from '../../../items/[name]/mockItems'

const possibleItems = Object.values(mockItems)
  .filter(item => item.type !== 'armor' && item.stats.chargesPerGame !== undefined)
  .map(item => item.name)

function chest(itemCount: number): CellObject {
  return {
    kind: 'static', name: 'chest',
    chest: { mode: 'random', itemCount, possibleItems, canInspect: true },
  }
}

export const outerChest = chest(4)
export const centralChest = chest(6)
export const flagshipOuterChest = chest(5)
export const flagshipCentralChest = chest(7)
