import type { GameState } from '../../store/gameSlice/types'
import PowerStation from '../Statics/PowerStation/PowerStation'

export type GameResult = 'victory' | 'defeat' | null

export function stationsLost(game: GameState) {
  return game.initialStationCount > 0 && PowerStation.countWorking(game.statics) === 0
}

export default function getGameResult(game: GameState): GameResult {
  const { players } = game
  if (!players.length) return null
  if (stationsLost(game)) return 'defeat'
  // A player waiting to respawn still has lives left.
  if (!players.some((slot) => slot.controller !== 'ai' && slot.data.lives > 0)) return 'defeat'
  if (!players.some((slot) => slot.controller === 'ai' && slot.data.lives > 0)) return 'victory'
  return null
}
