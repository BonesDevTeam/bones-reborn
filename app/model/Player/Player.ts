import type { PlayerApiData, PlayerData } from './types'

export default class Player {
  name: string
  displayName: string
  image: string
  maxMovePoints: number
  currentMovePoints: number

  constructor({
    name,
    displayName,
    image,
    maxMovePoints,
    currentMovePoints,
  }: PlayerData) {
    this.name = name
    this.displayName = displayName
    this.image = image
    this.maxMovePoints = maxMovePoints
    this.currentMovePoints = Math.min(
      currentMovePoints ?? maxMovePoints,
      maxMovePoints,
    )
  }

  static fromApi(data: PlayerApiData): Player {
    return new Player({
      name: data.name,
      displayName: data.displayName,
      image: data.image,
      maxMovePoints: data.stats.movePoints,
    })
  }

  static fromJSON(data: PlayerData): Player {
    return new Player(data)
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
    }
  }
}
