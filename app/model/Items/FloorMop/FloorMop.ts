import Item from '../Item/Item'
import type { ShotTarget } from '../Item/types'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import { canPushTo, pushPlayer } from '../../Characters/Player/pushPlayer'

export default class FloorMop extends Item {
  readonly type = 'floorMop' as const

  get infoStats() {
    return { ...this.stats, pushDistance: 1 }
  }

  toJSON() {
    return { ...this.toBaseData(), type: this.type }
  }

  private actionAt(state: GameState, position: Point) {
    const origin = state.players[state.currentPlayerIndex].position
    const dx = position.x - origin.x
    const dy = position.y - origin.y
    if (Math.abs(dx) + Math.abs(dy) !== 1) return
    const next = { x: position.x + dx, y: position.y + dy }
    const here = (p: Point) => p.x === position.x && p.y === position.y
    const player = state.players.findIndex(p => p.data.lives > 0 && !p.isRespawning && here(p.position))
    if (player >= 0) {
      if (canPushTo(state, next)) return { kind: 'player' as const, player, next }
      return
    }
    for (let i = state.statics.length - 1; i >= 0; i--) {
      const slot = state.statics[i]
      if (!here(slot.position)) continue
      const { type, currentHp } = slot.data
      if (this.stats.cleanable?.some(rule =>
        rule.type === type && (!rule.destroyedOnly || currentHp === 0))) {
        return { kind: 'clean' as const, index: i }
      }
      if ((type === 'core' || type === 'mine') && currentHp !== 0 && canPushTo(state, next) &&
        !state.statics.some(s => s.position.x === next.x && s.position.y === next.y &&
          (s.data.type === 'mine' || s.data.type === 'core'))) {
        return { kind: 'push' as const, index: i, next }
      }
      return
    }
  }

  getTargets(state: GameState): ShotTarget[] {
    if (!state.fieldSize) return []
    const origin = state.players[state.currentPlayerIndex].position
    const targets: ShotTarget[] = []
    for (const position of getNeighboringCells(origin, state.fieldSize)) {
      const action = this.actionAt(state, position)
      if (action) targets.push({
        position, minDamage: 0, maxDamage: 0,
        kind: action.kind === 'player' ? 'player' : 'static',
        mopAction: action.kind === 'clean' ? 'clean' : 'push',
      })
    }
    return targets
  }

  useAt(state: GameState, position: Point) {
    const action = this.actionAt(state, position)
    if (!action) return false
    if (action.kind === 'player') {
      pushPlayer(state, action.player, action.next)
    } else {
      const [slot] = state.statics.splice(action.index, 1)
      if (action.kind === 'push') {
        slot.position = action.next
        const fire = state.statics.findIndex(s => s.data.type === 'fire')
        state.statics.splice(fire < 0 ? state.statics.length : fire, 0, slot)
      }
    }
    return true
  }
}
