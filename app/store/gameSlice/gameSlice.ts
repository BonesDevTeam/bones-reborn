import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import Player from '../../model/Player/Player'
import { createStaticFromJSON } from '../../model/StaticObject/createStatic'
import type { PlayerSlot } from '../../model/Player/types'
import type { StaticSlot } from '../../model/StaticObject/types'
import type { Point } from '../../shared/types'
import type { GameState, MoveBlockReason } from './types'

export type { GameState, MoveBlockReason }

// The store holds plain data only (toJSON()) so the state stays serializable.
const initialState: GameState = {
  players: [],
  statics: [],
  currentPlayerIndex: 0,
  fieldSize: null,
}

const MOVE_COST = 1

function getTarget(state: GameState, delta: Point): Point | null {
  const slot = state.players[state.currentPlayerIndex]
  if (!slot) return null

  return { x: slot.position.x + delta.x, y: slot.position.y + delta.y }
}

// Why the current player cannot step in the delta direction, or null if they can.
export function getMoveBlockReason(
  state: GameState,
  delta: Point,
): MoveBlockReason | null {
  const slot = state.players[state.currentPlayerIndex]
  const target = getTarget(state, delta)
  const { fieldSize } = state
  if (!slot || !target || !fieldSize) return 'edge'

  if (!Player.fromJSON(slot.data).canMove(MOVE_COST)) return 'noPoints'

  const isInside =
    target.x >= 0 &&
    target.y >= 0 &&
    target.x < fieldSize.columns &&
    target.y < fieldSize.rows
  if (!isInside) return 'edge'

  const isSameCell = (position: Point) =>
    position.x === target.x && position.y === target.y
  if (state.players.some((other) => isSameCell(other.position))) return 'player'
  if (
    state.statics.some(
      (item) =>
        isSameCell(item.position) &&
        !createStaticFromJSON(item.data).isPassable,
    )
  ) {
    return 'static'
  }

  return null
}

// The cell the current player can step into, or null if the move is impossible.
export function getMoveTarget(state: GameState, delta: Point): Point | null {
  return getMoveBlockReason(state, delta) ? null : getTarget(state, delta)
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setPlayers(state, action: PayloadAction<PlayerSlot[]>) {
      state.players = action.payload
      state.currentPlayerIndex = 0
    },
    setStatics(state, action: PayloadAction<StaticSlot[]>) {
      state.statics = action.payload
    },
    setFieldSize(
      state,
      action: PayloadAction<{ columns: number; rows: number }>,
    ) {
      state.fieldSize = action.payload
    },
    movePlayer(state, action: PayloadAction<Point>) {
      const target = getMoveTarget(state, action.payload)
      if (!target) return

      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(MOVE_COST)
      slot.data = player.toJSON()
      slot.position = target
    },
    endTurn(state) {
      if (!state.players.length) return

      state.currentPlayerIndex =
        (state.currentPlayerIndex + 1) % state.players.length
      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.resetMovePoints()
      slot.data = player.toJSON()
    },
  },
})

export const { setPlayers, setStatics, setFieldSize, movePlayer, endTurn } =
  gameSlice.actions
export default gameSlice.reducer
