import StaticObject from '../StaticObject/StaticObject'
import type { StaticData } from '../StaticObject/types'

export default class WaterHole extends StaticObject {
  readonly type = 'waterHole'
  readonly pool: number
  readonly capacity: number

  constructor(data: StaticData) {
    super(data)
    this.pool = data.waterPool ?? 0
    this.capacity = data.waterCapacity ?? 1
  }

  get isPassable() { return false }
  get blocksShots() { return false }
  get state() {
    if (!this.pool) return 'empty'
    if (this.pool >= this.capacity) return 'full'
    return this.pool * 2 >= this.capacity ? 'half' : 'little'
  }

  toJSON(): StaticData {
    return { ...super.toJSON(), waterPool: this.pool, waterCapacity: this.capacity }
  }
}
