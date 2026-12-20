import StaticObject from '../StaticObject/StaticObject'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import randomElement from '../../../lib/randomElement/randomElement'

export default class Stairs extends StaticObject {
  readonly type = 'stairs'

  static isActive(state: GameState, position: Point): boolean {
    for (let i = state.statics.length - 1; i >= 0; i--) {
      const slot = state.statics[i]
      if (Stairs.isSameCell(slot.position, position)) {
        return slot.data.type === 'stairs'
      }
    }
    return false
  }

  private static destinationOptions(
    state: GameState,
    entrance: Point,
    playerIndex = state.currentPlayerIndex,
  ) {
    const fieldSize = state.fieldSize
    if (!fieldSize || !Stairs.isActive(state, entrance)) return []

    const occupiedCells = [
      ...state.statics.map((slot) => slot.position),
      ...state.players.flatMap((slot, index) =>
        index !== playerIndex &&
        slot.data.lives > 0 &&
        !slot.isRespawning
          ? [slot.position]
          : [],
      ),
    ]
    return state.statics
      .filter(
        (slot) =>
          slot.data.type === 'stairs' &&
          Stairs.isActive(state, slot.position) &&
          !Stairs.isSameCell(slot.position, entrance),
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
  }

  static canTravel(state: GameState, entrance: Point, playerIndex: number) {
    return Stairs.destinationOptions(state, entrance, playerIndex).length > 0
  }

  static getDestination(
    state: GameState,
    entrance: Point,
    playerIndex = state.currentPlayerIndex,
  ): Point | null {
    const destination = randomElement(Stairs.destinationOptions(state, entrance, playerIndex))
    return destination ? randomElement(destination.exits) : null
  }

  static isValidDestination(
    state: GameState,
    entrance: Point,
    destination: Point,
    playerIndex = state.currentPlayerIndex,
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

    if (!Stairs.isActive(state, entrance)) return false
    const isNearDestinationStairs = state.statics.some(
      (slot) =>
        slot.data.type === 'stairs' &&
        Stairs.isActive(state, slot.position) &&
        !Stairs.isSameCell(slot.position, entrance) &&
        getNeighboringCells(slot.position, fieldSize).some((cell) =>
          Stairs.isSameCell(cell, destination),
        ),
    )
    const hasStatic = state.statics.some((slot) =>
      Stairs.isSameCell(slot.position, destination),
    )
    const hasPlayer = state.players.some(
      (slot, index) =>
        index !== playerIndex &&
        slot.data.lives > 0 &&
        !slot.isRespawning &&
        Stairs.isSameCell(slot.position, destination),
    )

    return isNearDestinationStairs && !hasStatic && !hasPlayer
  }

  get state(): string {
    return 'default'
  }

  get isPassable(): boolean {
    return true
  }

  get blocksShots(): boolean {
    return false
  }

  private static isSameCell(a: Point, b: Point): boolean {
    return a.x === b.x && a.y === b.y
  }
}
