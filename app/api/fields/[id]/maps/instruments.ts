import type { CellObject } from '../../../../model/Field/types'

export const instruments: CellObject = {
  kind: 'static',
  name: 'instruments',
  chest: {
    mode: 'fixed',
    items: ['hammer', 'floorMop'],
    replenish: true,
    canInspect: true,
  },
}
