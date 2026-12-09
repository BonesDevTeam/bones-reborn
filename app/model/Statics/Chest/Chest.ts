import StaticObject from '../StaticObject/StaticObject'
import type { ChestData, StaticData } from '../StaticObject/types'

export default class Chest extends StaticObject {
  readonly type = 'chest'
  chest: ChestData

  constructor(data: StaticData) {
    super(data)
    if (!data.chest) throw new Error(`Chest "${data.name}" has no contents.`)
    this.chest = {
      ...data.chest,
      possibleItems: [...data.chest.possibleItems],
      remainingItems: [...data.chest.remainingItems],
    }
  }

  get isPassable(): boolean {
    return false
  }

  get blocksShots(): boolean {
    return false
  }

  get state(): string {
    return this.chest.remainingItems.length ? 'full' : 'empty'
  }

  toJSON(): StaticData {
    return { ...super.toJSON(), chest: this.chest }
  }
}
