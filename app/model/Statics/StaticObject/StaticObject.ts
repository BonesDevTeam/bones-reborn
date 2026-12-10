import type { StaticData, StaticType } from './types'

export default abstract class StaticObject {
  abstract readonly type: StaticType
  name: string
  displayName: string
  description?: string
  images: Record<string, string>
  size: number
  maxHp?: number
  movementPenalty: number
  currentHp?: number
  fuseTurnsRemaining?: number

  constructor({
    name,
    displayName,
    description,
    images,
    size,
    maxHp,
    movementPenalty,
    currentHp,
    fuseTurnsRemaining,
  }: StaticData) {
    this.name = name
    this.displayName = displayName
    this.description = description
    this.images = images
    this.size = size ?? 1
    this.maxHp = maxHp
    this.movementPenalty = movementPenalty
    this.fuseTurnsRemaining = fuseTurnsRemaining
    if (maxHp === undefined && currentHp !== undefined) {
      throw new Error(`Static object "${name}" has current HP but no max HP.`)
    }
    this.currentHp =
      maxHp === undefined ? undefined : Math.min(currentHp ?? maxHp, maxHp)
  }

  abstract get isPassable(): boolean

  abstract get blocksShots(): boolean

  abstract get state(): string

  get image(): string {
    return this.images[this.state]
  }

  takeDamage(amount: number): void {
    if (this.currentHp === undefined) {
      throw new Error(`Static object "${this.name}" does not have HP.`)
    }
    this.currentHp = Math.max(0, this.currentHp - amount)
  }

  toJSON(): StaticData {
    return {
      name: this.name,
      displayName: this.displayName,
      type: this.type,
      description: this.description,
      images: this.images,
      size: this.size,
      movementPenalty: this.movementPenalty,
      ...(this.maxHp === undefined
        ? {}
        : { maxHp: this.maxHp, currentHp: this.currentHp }),
      ...(this.fuseTurnsRemaining === undefined
        ? {}
        : { fuseTurnsRemaining: this.fuseTurnsRemaining }),
    }
  }
}
