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
      remainingItems: [...data.chest.remainingItems],
      ...(data.chest.mode === 'random'
        ? { possibleItems: [...data.chest.possibleItems] }
        : { items: [...data.chest.items] }),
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

  takeItem() {
    const item = this.chest.remainingItems.shift()
    if (item && this.chest.mode === 'fixed' && this.chest.replenish) {
      this.chest.remainingItems.push(item)
    }
  }

  toJSON(): StaticData {
    return { ...super.toJSON(), chest: this.chest }
  }
}
