import type { GameState } from '../../store/gameSlice/types'
import type { Point } from '../../shared/types'
import { occupiedCells } from '../Statics/Core/bombardment'

function strikeReef(state: GameState, random: () => number) {
  if (!state.fieldSize || !state.waterTemplates) return false
  const occupied = occupiedCells(state)
  for (const { spawnPosition, controller } of state.players) {
    if (controller !== 'ai' && spawnPosition) occupied.add(`${spawnPosition.x},${spawnPosition.y}`)
  }
  const free: Point[] = []
  for (let y = 0; y < state.fieldSize.rows; y++) {
    for (let x = 0; x < state.fieldSize.columns; x++) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y })
    }
  }
  if (!free.length) return false
  state.statics.push({
    position: free[Math.floor(random() * free.length)],
    data: { ...state.waterTemplates.waterHole },
  })
  return true
}

export function advanceCataclysms(state: GameState, random: () => number) {
  const round = state.turnNumber
  if (state.stolenChests != null || state.turnsBeforeCataclysm <= 0 ||
      (round - 1) % state.turnsBeforeCataclysm !== 0) return
  const reefsOnly = state.survival?.frigates === false
  const reef = (reefsOnly || random() < 0.5) && strikeReef(state, random)
  if (reefsOnly && !reef) return
  state.cataclysms.push({ kind: reef ? 'reef' : 'ship', round })
}

export function fleetVolleySize(state: GameState) {
  return state.cataclysms.filter(event => event.kind === 'ship').length
}
