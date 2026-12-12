import StaticObject from '../StaticObject/StaticObject'
import type { StaticData } from '../StaticObject/types'

export default class Fire extends StaticObject {
  readonly type = 'fire'
  readonly level: number
  readonly unfueledRounds: number

  constructor(data: StaticData) {
    super(data)
    this.level = data.fireLevel ?? 1
    this.unfueledRounds = data.unfueledRounds ?? 0
  }

  get state() {
    return this.level === 3 ? 'big' : this.level === 2 ? 'mid' : 'small'
  }

  get isPassable() { return this.level === 1 }
  get blocksShots() { return this.level === 3 }

  toJSON(): StaticData {
    return { ...super.toJSON(), fireLevel: this.level, unfueledRounds: this.unfueledRounds }
  }
}
