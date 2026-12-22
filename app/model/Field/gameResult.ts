import type { GameState } from '../../store/gameSlice/types'
import PowerStation from '../Statics/PowerStation/PowerStation'

export type GameResult = 'victory' | 'defeat' | null
export const CHEST_LIMIT = 5

export function countEnemies(game: GameState) {
  if (game.pvpSeat !== undefined) {
    return game.players.filter((p, i) => i !== game.pvpSeat && p.data.lives > 0).length
  }
  let count = 0
  for (const slot of game.players) {
    if (slot.controller === 'ai' && slot.data.lives > 0) count++
  }
  for (const { data } of game.statics) {
    if (data.cannon && (data.currentHp ?? 0) > 0) count++
  }
  return count
}

export function stationsLost(game: GameState) {
  return game.initialStationCount > 0 && PowerStation.countWorking(game.statics) === 0
}

export default function getGameResult(game: GameState): GameResult {
  const { players } = game
  if (!players.length) return null
  if (game.pvpSeat !== undefined) {
    if (stationsLost(game)) return 'defeat'
    if (game.pvpSeat >= 0 && players[game.pvpSeat].data.lives <= 0) return 'defeat'
    const alive = players.filter(p => p.controller !== 'ai' && p.data.lives > 0).length
    return alive === 0 ? 'defeat' : alive === 1 ? 'victory' : null
  }
  if ((game.stolenChests ?? 0) >= CHEST_LIMIT) return 'defeat'
  if (stationsLost(game)) return 'defeat'
  // A player waiting to respawn still has lives left.
  if (!players.some((slot) => slot.controller !== 'ai' && slot.data.lives > 0)) return 'defeat'
  if (game.survival) return game.statics.some(slot => slot.data.type === 'waterHole') ? null : 'victory'
  if (game.stolenChests != null && game.statics.some(({ data }) =>
    data.type === 'ratsNest' && data.currentHp)) return null
  return countEnemies(game) === 0 ? 'victory' : null
}
