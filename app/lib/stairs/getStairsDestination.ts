import type { GameState } from '../../store/gameSlice/types'
import type { Point } from '../../shared/types'
import getNeighboringCells from '../grid/getNeighboringCells'
import randomElement from '../randomElement/randomElement'

function isSameCell(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

export default function getStairsDestination(
  state: GameState,
  entrance: Point,
): Point | null {
  const fieldSize = state.fieldSize
  if (!fieldSize) return null

  const occupiedCells = [
    ...state.statics.map((slot) => slot.position),
    ...state.players.flatMap((slot, index) =>
      index !== state.currentPlayerIndex &&
      slot.data.lives > 0 &&
      !slot.isRespawning
        ? [slot.position]
        : [],
    ),
  ]
  const destinationOptions = state.statics
    .filter(
      (slot) =>
        slot.data.type === 'stairs' && !isSameCell(slot.position, entrance),
    )
    .map((slot) => ({
      position: slot.position,
      exits: getNeighboringCells(
        slot.position,
        fieldSize,
        occupiedCells,
        true,
      ),
    }))
    .filter(({ exits }) => exits.length > 0)
  const destination = randomElement(destinationOptions)
  return destination ? randomElement(destination.exits) : null
}
