import type { StaticData, StaticType } from './types'

export default abstract class StaticObject {
  abstract readonly type: StaticType
  name: string
  images: Record<string, string>
  maxHp: number
  currentHp: number

  constructor({ name, images, maxHp, currentHp }: StaticData) {
    this.name = name
    this.images = images
    this.maxHp = maxHp
    this.currentHp = Math.min(currentHp ?? maxHp, maxHp)
  }

  abstract get isPassable(): boolean

  abstract get state(): string

  get image(): string {
    return this.images[this.state]
  }

  takeDamage(amount: number): void {
    this.currentHp = Math.max(0, this.currentHp - amount)
  }

  toJSON(): StaticData {
    return {
      name: this.name,
      type: this.type,
      images: this.images,
      maxHp: this.maxHp,
      currentHp: this.currentHp,
    }
  }
}
