import StaticObject from '../StaticObject/StaticObject'
import type { BoxState } from './types'

// A destructible impassable wall; a destroyed box (zero) becomes passable.
export default class Box extends StaticObject {
  readonly type = 'box'

  get state(): BoxState {
    if (this.currentHp <= 0) return 'zero'
    return this.currentHp <= this.maxHp / 2 ? 'half' : 'full'
  }

  get isPassable(): boolean {
    return this.state === 'zero'
  }
}
