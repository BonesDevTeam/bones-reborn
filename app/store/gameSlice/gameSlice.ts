import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { createItemFromJSON } from '../../model/Item/createItem'
import Player from '../../model/Player/Player'
import { createStaticFromJSON } from '../../model/StaticObject/createStatic'
import type { PlayerSlot } from '../../model/Player/types'
import type { StaticSlot } from '../../model/StaticObject/types'
import type { Point } from '../../shared/types'
import type { GameState, MoveBlockReason, ShotTarget } from './types'

export type { GameState, MoveBlockReason, ShotTarget }

// The store holds plain data only (toJSON()) so the state stays serializable.
const initialState: GameState = {
  players: [],
  statics: [],
  currentPlayerIndex: 0,
  activeItemIndex: null,
  isBusy: false,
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
  if (state.isBusy) return 'busy'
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

const SHOT_DIRECTIONS: Point[] = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
]

// Why the item at `index` cannot be selected, or null if it can.
export function getItemBlockReason(
  state: GameState,
  index: number,
): 'noCharges' | 'noPoints' | null {
  const slot = state.players[state.currentPlayerIndex]
  const item = slot?.data.inventory[index]
  if (!slot || !item) return null
  if ((item.currentCharges ?? item.stats.maxCharges) <= 0) return 'noCharges'
  if ((slot.data.currentMovePoints ?? 0) < item.stats.useCost) return 'noPoints'
  return null
}

// Targets of the active item: in each of 4 directions the first solid static
// within the item radius. Players block the line of fire but are not targets yet.
export function getShotTargets(
  state: GameState,
  itemIndex: number | null = state.activeItemIndex,
): ShotTarget[] {
  const slot = state.players[state.currentPlayerIndex]
  const item = itemIndex === null ? undefined : slot?.data.inventory[itemIndex]
  const { fieldSize } = state
  if (!slot || !item || itemIndex === null || !fieldSize) return []
  if (getItemBlockReason(state, itemIndex)) return []

  const { radius, minDamage, maxDamage } = item.stats
  const targets: ShotTarget[] = []

  for (const direction of SHOT_DIRECTIONS) {
    for (let distance = 1; distance <= radius; distance++) {
      const position = {
        x: slot.position.x + direction.x * distance,
        y: slot.position.y + direction.y * distance,
      }
      const isInside =
        position.x >= 0 &&
        position.y >= 0 &&
        position.x < fieldSize.columns &&
        position.y < fieldSize.rows
      if (!isInside) break

      const isSameCell = (other: Point) =>
        other.x === position.x && other.y === position.y
      if (state.players.some((other) => isSameCell(other.position))) break

      const target = state.statics.find((object) => isSameCell(object.position))
      if (target && !createStaticFromJSON(target.data).isPassable) {
        targets.push({ position, kind: 'static', minDamage, maxDamage })
        break
      }
    }
  }

  return targets
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setPlayers(state, action: PayloadAction<PlayerSlot[]>) {
      state.players = action.payload
      state.currentPlayerIndex = 0
      state.activeItemIndex = null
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

      state.activeItemIndex = null

      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(MOVE_COST)
      slot.data = player.toJSON()
      slot.position = target
    },
    selectItem(state, action: PayloadAction<number | null>) {
      if (state.isBusy) return

      const slot = state.players[state.currentPlayerIndex]
      const index = action.payload
      state.activeItemIndex =
        index !== null &&
        slot &&
        index >= 0 &&
        index < slot.data.inventory.length &&
        !getItemBlockReason(state, index)
          ? index
          : null
    },
    setBusy(state, action: PayloadAction<boolean>) {
      state.isBusy = action.payload
    },
    // Applied at the moment the bullet hits: spends a charge and damages the static.
    applyShot(state, action: PayloadAction<{ target: Point; damage: number }>) {
      const slot = state.players[state.currentPlayerIndex]
      const index = state.activeItemIndex
      if (!slot || index === null) return

      const item = createItemFromJSON(slot.data.inventory[index])
      item.spendCharge()
      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(item.stats.useCost)
      slot.data = {
        ...player.toJSON(),
        inventory: slot.data.inventory.map((data, i) =>
          i === index ? item.toJSON() : data,
        ),
      }
      if (getItemBlockReason(state, index)) state.activeItemIndex = null

      const { target, damage } = action.payload
      const targetSlot = state.statics.find(
        ({ position }) => position.x === target.x && position.y === target.y,
      )
      if (targetSlot) {
        const object = createStaticFromJSON(targetSlot.data)
        object.takeDamage(damage)
        targetSlot.data = object.toJSON()
      }
    },
    endTurn(state) {
      if (!state.players.length || state.isBusy) return

      state.activeItemIndex = null
      state.currentPlayerIndex =
        (state.currentPlayerIndex + 1) % state.players.length
      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.resetMovePoints()
      player.refillItems()
      slot.data = player.toJSON()
    },
  },
})

export const {
  setPlayers,
  setStatics,
  setFieldSize,
  movePlayer,
  selectItem,
  setBusy,
  applyShot,
  endTurn,
} = gameSlice.actions
export default gameSlice.reducer
