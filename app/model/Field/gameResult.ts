import type { PlayerSlot } from '../Characters/Player/types'

export type GameResult = 'victory' | 'defeat' | null

export default function getGameResult(players: readonly PlayerSlot[]): GameResult {
  if (!players.length) return null
  // A player waiting to respawn still has lives left.
  if (!players.some((slot) => slot.controller !== 'ai' && slot.data.lives > 0)) return 'defeat'
  if (!players.some((slot) => slot.controller === 'ai' && slot.data.lives > 0)) return 'victory'
  return null
}
