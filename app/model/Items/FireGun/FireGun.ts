import StaticInstaller from '../StaticInstaller/StaticInstaller'
import { createStaticFromJSON } from '../../Statics/StaticObject/createStatic'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'

export default class FireGun extends StaticInstaller {
  readonly type = 'fireGun'
  readonly staticType = 'fire'
  readonly staticName = 'fire'
  readonly placementOffsets = [
    { x: 0, y: -1 }, { x: 1, y: 0 },
    { x: 0, y: 1 }, { x: -1, y: 0 },
  ]

  getTargets(state: GameState, origin: Point): Point[] {
    const size = state.fieldSize
    if (!size) return []
    const targets: Point[] = []
    for (const direction of this.placementOffsets) {
      let end: Point | undefined
      for (let step = 1; step <= (this.stats.radius ?? 3); step++) {
        const x = origin.x + direction.x * step
        const y = origin.y + direction.y * step
        if (x < 0 || y < 0 || x >= size.columns || y >= size.rows) break
        end = { x, y }
        if (state.players.some(({ position, data, isRespawning }) =>
          data.lives > 0 && !isRespawning && position.x === x && position.y === y,
        )) break
        if (state.statics.some(({ position, data }) =>
          position.x === x && position.y === y && !createStaticFromJSON(data).isPassable,
        )) break
      }
      if (end) targets.push(end)
    }
    return targets
  }

  static getFlames(origin: Point, target: Point, size: NonNullable<GameState['fieldSize']>) {
    const dx = Math.sign(target.x - origin.x)
    const dy = Math.sign(target.y - origin.y)
    const distance = Math.abs(target.x - origin.x) + Math.abs(target.y - origin.y)
    const flames = [{ position: target, level: 3 }]
    for (const side of [-1, 1]) {
      const x = target.x + side * dy
      const y = target.y + side * dx
      if (x >= 0 && y >= 0 && x < size.columns && y < size.rows) {
        flames.push({ position: { x, y }, level: 3 })
      }
    }
    for (let i = 1; i < distance; i++) {
      flames.push({
        position: { x: target.x - dx * i, y: target.y - dy * i },
        level: 3 - i,
      })
    }
    return flames
  }
}
