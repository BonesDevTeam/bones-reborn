import StaticObject from '../StaticObject/StaticObject'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'

export default class Ice extends StaticObject {
  readonly type = 'ice'
  get state() { return 'solo' }
  get isPassable() { return true }
  get blocksShots() { return false }

  static next(state: GameState, point: Point, delta: Point): Point | null {
    if (Math.abs(delta.x) + Math.abs(delta.y) !== 1) return null
    const icy = state.statics.some(s => s.data.type === 'ice' &&
      s.position.x === point.x && s.position.y === point.y)
    return icy ? { x: point.x + delta.x, y: point.y + delta.y } : null
  }
}
