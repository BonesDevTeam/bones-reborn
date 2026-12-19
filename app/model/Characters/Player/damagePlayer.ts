import type { GameState } from '../../../store/gameSlice/types'
import type { BodyPart } from './types'
import Player from './Player'

export default function damagePlayer(
  state: GameState,
  victimIndex: number,
  part: BodyPart,
  amount: number,
  ownerIndex?: number | 'cannon',
) {
  const slot = state.players[victimIndex]
  if (!slot || slot.isRespawning || slot.data.lives <= 0) return

  const player = Player.fromJSON(slot.data)
  const fatal = player.takeDamage(part, amount)
  slot.data = player.toJSON()
  if (!fatal) return

  slot.isRespawning = player.lives > 0
  state.fatalities ??= []
  state.fatalities.push({
    victimIndex,
    accident: ownerIndex == null,
    killerIndex: ownerIndex === victimIndex ? null : ownerIndex ?? null,
  })
}
