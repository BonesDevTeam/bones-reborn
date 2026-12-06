import StaticObject from '../StaticObject/StaticObject'
import type { BoxState } from './types'

// A destructible impassable wall; a destroyed box (zero) becomes passable.
export default class Box extends StaticObject {
  readonly type = 'box'

  private get hitPoints(): { current: number; maximum: number } {
    if (this.currentHp === undefined || this.maxHp === undefined) {
      throw new Error(`Box "${this.name}" must define HP.`)
    }
    return { current: this.currentHp, maximum: this.maxHp }
  }

  get state(): BoxState {
    const { current, maximum } = this.hitPoints
    if (current <= 0) return 'zero'
    return current <= maximum / 2 ? 'half' : 'full'
  }

  get isPassable(): boolean {
    return this.state === 'zero'
  }
}
