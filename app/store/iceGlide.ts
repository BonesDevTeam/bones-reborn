import type { GameState } from './gameSlice/types'
import type { Point } from '../shared/types'

export interface IceGlide {
  actor: number
  from: Point
  to: Point
  startedAt: number
  duration: number
}

// PvP snapshots omit the engine's pending slide direction. The step counter
// distinguishes actual movement from respawns, stairs and map teleports.
export function iceGlide(before: GameState, after: GameState): IceGlide | undefined {
  const actor = before.currentPlayerIndex
  if ((after.steps?.[actor] ?? 0) !== (before.steps?.[actor] ?? 0) + 1) return
  const from = before.players[actor]?.position
  const to = after.players[actor]?.position
  if (!from || !to || Math.abs(to.x - from.x) + Math.abs(to.y - from.y) !== 1) return
  if (!before.statics.some(({ data, position }) => data.type === 'ice' &&
    ((position.x === from.x && position.y === from.y) ||
     (position.x === to.x && position.y === to.y)))) return
  return { actor, from, to, startedAt: performance.now(), duration: 120 }
}
