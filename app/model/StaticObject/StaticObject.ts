import type { StaticData, StaticType } from './types'

export default abstract class StaticObject {
  abstract readonly type: StaticType
  name: string
  images: Record<string, string>
  maxHp?: number
  movementPenalty: number
  currentHp?: number

  constructor({
    name,
    images,
    maxHp,
    movementPenalty,
    currentHp,
  }: StaticData) {
    this.name = name
    this.images = images
    this.maxHp = maxHp
    this.movementPenalty = movementPenalty
    if (maxHp === undefined && currentHp !== undefined) {
      throw new Error(`Static object "${name}" has current HP but no max HP.`)
    }
    this.currentHp =
      maxHp === undefined ? undefined : Math.min(currentHp ?? maxHp, maxHp)
  }

  abstract get isPassable(): boolean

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
      type: this.type,
      images: this.images,
      movementPenalty: this.movementPenalty,
      ...(this.maxHp === undefined
        ? {}
        : { maxHp: this.maxHp, currentHp: this.currentHp }),
    }
  }
}
