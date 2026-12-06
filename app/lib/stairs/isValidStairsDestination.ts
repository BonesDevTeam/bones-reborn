import type { GameState } from '../../store/gameSlice/types'
import type { Point } from '../../shared/types'
import getNeighboringCells from '../grid/getNeighboringCells'

function isSameCell(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

export default function isValidStairsDestination(
  state: GameState,
  entrance: Point,
  destination: Point,
): boolean {
  const fieldSize = state.fieldSize
  if (
    !fieldSize ||
    destination.x < 0 ||
    destination.y < 0 ||
    destination.x >= fieldSize.columns ||
    destination.y >= fieldSize.rows
  ) {
    return false
  }

  const enteredStairs = state.statics.some(
    (slot) =>
      slot.data.type === 'stairs' && isSameCell(slot.position, entrance),
  )
  const isNearDestinationStairs = state.statics.some(
    (slot) =>
      slot.data.type === 'stairs' &&
      !isSameCell(slot.position, entrance) &&
      getNeighboringCells(slot.position, fieldSize).some((cell) =>
        isSameCell(cell, destination),
      ),
  )
  const hasStatic = state.statics.some((slot) =>
    isSameCell(slot.position, destination),
  )
  const hasPlayer = state.players.some(
    (slot, index) =>
      index !== state.currentPlayerIndex &&
      slot.data.lives > 0 &&
      !slot.isRespawning &&
      isSameCell(slot.position, destination),
  )

  return enteredStairs && isNearDestinationStairs && !hasStatic && !hasPlayer
}
