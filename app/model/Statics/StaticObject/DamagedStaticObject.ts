import StaticObject from './StaticObject'
import type { DamagedStaticState } from './types'

export default abstract class DamagedStaticObject extends StaticObject {
  private get hitPoints(): { current: number; maximum: number } {
    if (this.currentHp === undefined || this.maxHp === undefined) {
      throw new Error(`Static object "${this.name}" must define HP.`)
    }
    return { current: this.currentHp, maximum: this.maxHp }
  }

  get state(): DamagedStaticState {
    const { current, maximum } = this.hitPoints
    if (current <= 0) return 'zero'
    return current <= maximum / 2 ? 'half' : 'full'
  }

  get isPassable(): boolean {
    return this.state === 'zero'
  }

  get blocksShots(): boolean {
    return this.state !== 'zero'
  }
}
