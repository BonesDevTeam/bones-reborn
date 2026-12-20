import type { Combatant, GameState } from '../../store/gameSlice/types'

export default function recordFatality(state: GameState, victimIndex: Combatant, owner?: Combatant) {
  // Different cannons share one statistics row, but can destroy each other.
  const self = typeof owner === 'number' && owner === victimIndex
  state.fatalities ??= []
  state.fatalities.push({
    victimIndex,
    accident: owner == null,
    killerIndex: self ? null : owner ?? null,
  })
}
