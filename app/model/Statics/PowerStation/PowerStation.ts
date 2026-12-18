import DamagedStaticObject from '../StaticObject/DamagedStaticObject'
import type { StaticSlot } from '../StaticObject/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import type { Point } from '../../../shared/types'

export default class PowerStation extends DamagedStaticObject {
  readonly type = 'powerStation'

  static surrounded(statics: readonly StaticSlot[], size: { columns: number; rows: number },
    isPassable: (slot: StaticSlot) => boolean): Point[] {
    const working = statics.filter(s => s.data.type === 'powerStation' && (s.data.currentHp ?? 0) > 0)
    if (!working.length) return []
    const key = ({ x, y }: Point) => `${x},${y}`
    const blocked = new Set(statics.filter(s => !isPassable(s)).map(s => key(s.position)))
    return working.map(s => s.position).filter(position =>
      getNeighboringCells(position, size, [], false, 8).every(cell => blocked.has(key(cell))),
    )
  }

  static countWorking(statics: readonly StaticSlot[]) {
    return statics.filter(({ data }) =>
      data.type === 'powerStation' && (data.currentHp ?? 0) > 0,
    ).length
  }
}
