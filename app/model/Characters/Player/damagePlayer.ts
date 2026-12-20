import type { Combatant, GameState } from '../../../store/gameSlice/types'
import recordFatality from '../../Field/recordFatality'
import type { BodyPart } from './types'
import Player from './Player'

export default function damagePlayer(
  state: GameState,
  victimIndex: number,
  part: BodyPart,
  amount: number,
  ownerIndex?: Combatant,
) {
  const slot = state.players[victimIndex]
  if (!slot || slot.isRespawning || slot.data.lives <= 0) return

  const player = Player.fromJSON(slot.data)
  const fatal = player.takeDamage(part, amount)
  slot.data = player.toJSON()
  if (!fatal) return

  slot.isRespawning = player.lives > 0
  recordFatality(state, victimIndex, ownerIndex)
}
