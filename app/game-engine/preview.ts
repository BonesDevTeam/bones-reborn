import Player from '../model/Characters/Player/Player'
import { getMoveCost, getMoveTarget, getItemBlockReason } from '../store/gameSlice/gameSlice'
import type { GameState } from '../store/gameSlice/types'
import type { Command } from './types'

// This state is only for display while waiting for the authoritative response.
export function preview(game: GameState, data: Command): GameState | undefined {
  if (data.op === 'select' && data.index !== undefined &&
      (data.index === null || !getItemBlockReason(game, data.index))) {
    return { ...game, activeItemIndex: data.index }
  }
  if (data.op === 'move' && data.x !== undefined && data.y !== undefined && game.activeItemIndex === null) {
    const position = getMoveTarget(game, { x: data.x, y: data.y })
    if (!position || game.statics.some(s => s.position.x === position.x && s.position.y === position.y)) return
    const players = game.players.slice()
    const slot = players[game.currentPlayerIndex]
    const player = Player.fromJSON(slot.data)
    player.spendMovePoints(getMoveCost(game, position, player))
    players[game.currentPlayerIndex] = { ...slot, position, data: { ...slot.data, currentMovePoints: player.currentMovePoints } }
    return { ...game, players }
  }
}
