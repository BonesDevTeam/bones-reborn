import type { Combatant, GameState } from '../../store/gameSlice/types'

export default function recordFatality(state: GameState, victimIndex: Combatant, owner?: Combatant) {
  // Different cannons share one statistics row, but can destroy each other.
  const self = typeof owner === 'number' && owner === victimIndex
  if (state.treasure && !self && typeof owner === 'number' && typeof victimIndex === 'number' &&
      state.players[owner]?.controller === 'human' && state.players[victimIndex]?.controller === 'human') {
    state.treasure.scores[owner]++
  }
  state.fatalities ??= []
  state.fatalities.push({
    victimIndex,
    accident: owner == null,
    killerIndex: self ? null : owner ?? null,
  })
}
