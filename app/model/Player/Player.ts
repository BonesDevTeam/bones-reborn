import { createItemFromJSON } from '../Item/createItem'
import type Item from '../Item/Item'
import type { ItemData } from '../Item/types'
import type { PlayerApiData, PlayerData } from './types'

export default class Player {
  name: string
  displayName: string
  image: string
  maxMovePoints: number
  currentMovePoints: number
  inventory: ItemData[]

  constructor({
    name,
    displayName,
    image,
    maxMovePoints,
    currentMovePoints,
    inventory,
  }: PlayerData) {
    this.name = name
    this.displayName = displayName
    this.image = image
    this.maxMovePoints = maxMovePoints
    this.currentMovePoints = Math.min(
      currentMovePoints ?? maxMovePoints,
      maxMovePoints,
    )
    this.inventory = inventory
  }

  static fromApi(data: PlayerApiData, startingItems: ItemData[]): Player {
    return new Player({
      name: data.name,
      displayName: data.displayName,
      image: data.image,
      maxMovePoints: data.stats.movePoints,
      inventory: startingItems.map((data) => createItemFromJSON(data).toJSON()),
    })
  }

  static fromJSON(data: PlayerData): Player {
    return new Player(data)
  }

  get items(): Item[] {
    return this.inventory.map(createItemFromJSON)
  }

  refillItems(): void {
    this.inventory = this.items.map((item) => {
      item.refillCharges()
      return item.toJSON()
    })
  }

  canMove(cost = 1): boolean {
    return this.currentMovePoints >= cost
  }

  spendMovePoints(amount: number): void {
    this.currentMovePoints = Math.max(0, this.currentMovePoints - amount)
  }

  resetMovePoints(): void {
    this.currentMovePoints = this.maxMovePoints
  }

  toJSON(): PlayerData {
    return {
      name: this.name,
      displayName: this.displayName,
      image: this.image,
      maxMovePoints: this.maxMovePoints,
      currentMovePoints: this.currentMovePoints,
      inventory: this.inventory,
    }
  }
}
