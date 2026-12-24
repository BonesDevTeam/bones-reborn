import { createNextState, createSlice, type PayloadAction, type UnknownAction } from '@reduxjs/toolkit'
import RatsNest from '../../model/Statics/RatsNest/RatsNest'
import { planFlood, landWater, applyDrowning } from '../../model/Statics/Water/advanceWater'
import { escapeWithChest, interactRat } from '../../model/Characters/Rat/Rat'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import HealingItem from '../../model/Items/HealingItem/HealingItem'
import MovementRestorer from '../../model/Items/MovementRestorer/MovementRestorer'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import Weapon from '../../model/Items/Weapon/Weapon'
import RumBottle from '../../model/Items/RumBottle/RumBottle'
import Armor from '../../model/Items/Armor/Armor'
import CoreThrower from '../../model/Items/CoreThrower/CoreThrower'
import MapTeleport from '../../model/Items/MapTeleport/MapTeleport'
import OilTanker from '../../model/Items/OilTanker/OilTanker'
import FireGun from '../../model/Items/FireGun/FireGun'
import Hammer from '../../model/Items/Hammer/Hammer'
import FloorMop from '../../model/Items/FloorMop/FloorMop'
import RazeGun, { type RocketEvent } from '../../model/Items/RazeGun/RazeGun'
import RocketLauncher, { type RocketHit } from '../../model/Items/RocketLauncher/RocketLauncher'
import getNeighboringCells from '../../lib/grid/getNeighboringCells'
import Player, { MAX_INVENTORY_SLOTS } from '../../model/Characters/Player/Player'
import damagePlayer from '../../model/Characters/Player/damagePlayer'
import getGameResult from '../../model/Field/gameResult'
import PowerStation from '../../model/Statics/PowerStation/PowerStation'
import Cannon from '../../model/Statics/Cannon/Cannon'
import Ice from '../../model/Statics/Ice/Ice'
import Rifle from '../../model/Items/Rifle/Rifle'
import type { BodyPart, PlayerSlot } from '../../model/Characters/Player/types'
import type { ItemData } from '../../model/Items/Item/types'
import { createStaticFromJSON } from '../../model/Statics/StaticObject/createStatic'
import damageStatic from '../../model/Statics/StaticObject/damageStatic'
import type {
  StaticData,
  StaticSlot,
  StaticType,
} from '../../model/Statics/StaticObject/types'
import Mine from '../../model/Statics/Mine/Mine'
import Core from '../../model/Statics/Core/Core'
import { DEFAULT_TURNS_BEFORE_CATACLYSM } from '../../model/Statics/Core/bombardment'
import { advanceCataclysms, fleetVolleySize } from '../../model/Field/cataclysms'
import Oil from '../../model/Statics/Oil/Oil'
import Stairs from '../../model/Statics/Stairs/Stairs'
import advanceFire from '../../model/Statics/Fire/advanceFire'
import Chest from '../../model/Statics/Chest/Chest'
import type { Point } from '../../shared/types'
import type { GameState, MoveBlockReason, ShotTarget } from './types'

export type { GameState, MoveBlockReason, ShotTarget }

// The store holds plain data only (toJSON()) so the state stays serializable.
const initialState: GameState = {
  cannonQueue: [],
  stolenChests: null,
  players: [],
  statics: [],
  initialStationCount: 0,
  currentPlayerIndex: 0,
  turnNumber: 1,
  turnsBeforeCataclysm: DEFAULT_TURNS_BEFORE_CATACLYSM,
  cataclysms: [],
  pendingCores: 0,
  itemsUsed: {},
  steps: {},
  waterGenerated: 0,
  fatalities: [],
  activeItemIndex: null,
  isBusy: false,
  fieldSize: null,
  explosionEffect: null,
  movementRestorationEffect: null,
  oilStepEffect: null,
  fireStepEffect: null,
}

const BASE_MOVE_COST = 1
const CHEST_OPEN_COST = 1
export const DISCARD_COST = 1

export function canDiscardItem(state: GameState, index: number) {
  const slot = state.players[state.currentPlayerIndex]
  return !!slot?.data.inventory[index] && slot.controller === 'human' &&
    !slot.isRespawning && slot.data.lives > 0 && !state.isBusy &&
    (slot.data.currentMovePoints ?? 0) >= DISCARD_COST && !getGameResult(state)
}

function createSeededRandom(seed: number): () => number {
  let state = Math.floor(seed * 0x100000000)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x100000000
  }
}

function isSameCell(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y
}

function resolveFireLayers(state: GameState, statics = state.statics): StaticSlot[] {
  const flames = statics.filter(({ data }) => data.type === 'fire')
  if (!flames.length) return statics
  const burning = new Set(flames
    .filter(({ data }) => data.fireLevel === 3)
    .map(({ position }) => `${position.x},${position.y}`))
  const below = statics.filter(({ data, position }) => {
    if (data.type === 'fire') return false
    if (!burning.has(`${position.x},${position.y}`)) return true
    if (data.type === 'doubloonGenerator' && state.treasure) {
      (state.burnedChests ??= []).push(data)
    }
    return !!(state.survival && data.type === 'waterHole') || (data.currentHp ?? 0) > 0
  })
  return [...below, ...flames]
}

export function getChestBlockReason(
  state: GameState,
  position: Point,
): 'busy' | 'dead' | 'tooFar' | 'covered' | 'empty' | 'inventoryFull' | 'noPoints' | 'notChest' | null {
  const slot = state.players[state.currentPlayerIndex]
  if (state.isBusy) return 'busy'
  if (!slot || slot.data.lives <= 0 || slot.isRespawning) return 'dead'
  const object = state.statics.find(
    (candidate) => (candidate.data.type === 'chest' || candidate.data.type === 'doubloonGenerator') &&
      isSameCell(candidate.position, position),
  )
  if (!object) return 'notChest'
  if (Math.abs(slot.position.x - position.x) + Math.abs(slot.position.y - position.y) !== 1) {
    return 'tooFar'
  }
  for (let i = state.statics.length - 1; i >= 0; i--) {
    const top = state.statics[i]
    if (!isSameCell(top.position, position)) continue
    if (top !== object) return 'covered'
    break
  }
  if (object.data.type === 'doubloonGenerator') {
    if (!state.treasure || slot.controller !== 'human') return 'notChest'
    const player = Player.fromJSON(slot.data)
    return player.canMove(CHEST_OPEN_COST + player.itemUseWoundPenalty) ? null : 'noPoints'
  }
  const chest = createStaticFromJSON(object.data)
  if (!(chest instanceof Chest) || !chest.chest.remainingItems.length) return 'empty'
  if (slot.data.inventory.length >= MAX_INVENTORY_SLOTS) return 'inventoryFull'
  const player = Player.fromJSON(slot.data)
  if (!player.canMove(CHEST_OPEN_COST + player.itemUseWoundPenalty)) return 'noPoints'
  return null
}

export function getMoveCost(
  state: GameState,
  destination: Point,
  player: Player,
): number {
  // Rats use the turn counter as a flat action budget, even on difficult terrain.
  if (state.players[state.currentPlayerIndex]?.rat) return 1
  const penalty = state.statics.reduce(
    (sum, slot) => isSameCell(slot.position, destination)
      ? sum + (slot.data.movementPenalty ?? 0)
      : sum,
    0,
  )
  return BASE_MOVE_COST + player.movementWoundPenalty + penalty
}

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

  if (slot.data.lives <= 0) return 'dead'
  const player = Player.fromJSON(slot.data)
  if (!player.canMove(getMoveCost(state, target, player))) return 'noPoints'

  return getCellBlockReason(state, target)
}

function getCellBlockReason(state: GameState, target: Point): MoveBlockReason | null {
  const { fieldSize } = state
  if (!fieldSize) return 'edge'
  const isInside =
    target.x >= 0 &&
    target.y >= 0 &&
    target.x < fieldSize.columns &&
    target.y < fieldSize.rows
  if (!isInside) return 'edge'

  const isSameCell = (position: Point) =>
    position.x === target.x && position.y === target.y
  if (
    state.players.some(
      (other) =>
        other.data.lives > 0 &&
        !other.isRespawning &&
        isSameCell(other.position),
    )
  ) {
    return 'player'
  }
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

// Why the item at `index` cannot be selected, or null if it can.
export function getItemBlockReason(
  state: GameState,
  index: number,
): 'noCharges' | 'noPoints' | 'dead' | null {
  const slot = state.players[state.currentPlayerIndex]
  const item = slot?.data.inventory[index]
  if (!slot || !item) return null
  if (slot.data.lives <= 0) return 'dead'
  if (
    (item.currentCharges ?? item.stats.maxCharges) <= 0 ||
    item.chargesPerGame === 0
  ) {
    return 'noCharges'
  }
  const useCost =
    item.stats.useCost + Player.fromJSON(slot.data).itemUseWoundPenalty
  if ((slot.data.currentMovePoints ?? 0) < useCost) return 'noPoints'
  return null
}

export function getStaticPlacementTargets(
  state: GameState,
  origin: Point,
  offsets: readonly Point[],
  blockedStaticTypes: readonly StaticType[] = [],
): Point[] {
  const fieldSize = state.fieldSize
  if (state.isBusy || !fieldSize) return []

  return offsets
    .map((direction) => ({
      x: origin.x + direction.x,
      y: origin.y + direction.y,
    }))
    .filter(
      (position) =>
        position.x >= 0 &&
        position.y >= 0 &&
        position.x < fieldSize.columns &&
        position.y < fieldSize.rows &&
        !state.players.some(
          (other) =>
            other.data.lives > 0 &&
            !other.isRespawning &&
            isSameCell(other.position, position),
        ) &&
        !state.statics.some(
          (object) =>
            isSameCell(object.position, position) &&
            (blockedStaticTypes.includes(object.data.type) ||
              !createStaticFromJSON(object.data).isPassable),
        ),
    )
}

export function getStaticInstallerPlacementTargets(
  state: GameState,
  itemIndex: number | null = state.activeItemIndex,
): Point[] {
  if (itemIndex === null || state.isBusy) return []

  const slot = state.players[state.currentPlayerIndex]
  const itemData = slot?.data.inventory[itemIndex]
  if (!slot || !itemData || getItemBlockReason(state, itemIndex)) return []

  const item = createItemFromJSON(itemData)
  if (!(item instanceof StaticInstaller)) return []
  if (item instanceof FireGun) return item.getTargets(state, slot.position)

  if (item.type === 'matches') {
    if (!state.fieldSize) return []
    const occupied = state.players
      .filter((player) => player.data.lives > 0 && !player.isRespawning)
      .map((player) => player.position)
    return getNeighboringCells(slot.position, state.fieldSize, occupied, true).filter((point) =>
      !state.statics.some(({ data, position }) =>
        data.type === 'fire' && data.fireLevel === 3 && isSameCell(position, point),
      ),
    )
  }

  if (item instanceof OilTanker) {
    const size = state.fieldSize
    if (!size) return []
    return item.placementOffsets
      .map(({ x, y }) => ({ x: slot.position.x + x, y: slot.position.y + y }))
      .filter((target) =>
        target.x >= 0 && target.y >= 0 &&
        target.x < size.columns && target.y < size.rows &&
        getNeighboringCells(target, size, [], false, 8).length >= OilTanker.DROPS - 1,
      )
  }

  return getStaticPlacementTargets(
    state,
    slot.position,
    item.placementOffsets,
    item.blockedStaticTypes,
  )
}

export function getOilPatchPositions(state: GameState, target: Point): Point[] {
  if (!state.fieldSize) return []
  const neighbors = getNeighboringCells(target, state.fieldSize, [], false, 8)
  const positions = [target]
  while (positions.length < OilTanker.DROPS && neighbors.length) {
    const index = Math.floor(Math.random() * neighbors.length)
    positions.push(neighbors.splice(index, 1)[0])
  }
  return positions
}

function placeOil(state: GameState, position: Point, data: StaticData) {
  const existing = state.statics.findIndex(s => s.data.type === 'oil' && isSameCell(s.position, position))
  if (existing !== -1) state.statics.splice(existing, 1)
  const blocker = state.statics.findIndex(s =>
    isSameCell(s.position, position) && !createStaticFromJSON(s.data).isPassable)
  state.statics.splice(blocker === -1 ? state.statics.length : blocker, 0, {
    data: { ...data, fuseTurnsRemaining: Oil.DRYING_TURNS }, position,
  })
}

export function getMapTeleportTargets(
  state: GameState,
  itemIndex: number | null = state.activeItemIndex,
): Point[] {
  const fieldSize = state.fieldSize
  if (itemIndex === null || state.isBusy || !fieldSize) return []

  const slot = state.players[state.currentPlayerIndex]
  const itemData = slot?.data.inventory[itemIndex]
  if (
    !slot ||
    slot.isRespawning ||
    !itemData ||
    getItemBlockReason(state, itemIndex)
  ) {
    return []
  }

  const item = createItemFromJSON(itemData)
  if (!(item instanceof MapTeleport)) return []

  const directions = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ]

  return directions
    .map(({ x, y }) => ({
      x: slot.position.x + x * 3,
      y: slot.position.y + y * 3,
    }))
    .filter((position) => getCellBlockReason(state, position) === null)
}

export function getCoreBounceTargets(state: GameState, landing: Point): Point[] {
  const offsets = [
    { x: -1, y: -1 },
    { x: 0, y: -1 },
    { x: 1, y: -1 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: -1, y: 1 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ]
  return getStaticPlacementTargets(state, landing, offsets)
}

function detonateExplosives(
  state: GameState,
  initialCenters: Point[],
  random: () => number,
  stations: Point[] = [],
): void {
  const fieldSize = state.fieldSize
  if (!fieldSize || (!initialCenters.length && !stations.length)) return

  const stationKeys = new Set(stations.map(p => `${p.x},${p.y}`))
  const pendingCenters = [...stations, ...initialCenters]
  const queuedCenters = new Set(
    pendingCenters.map(({ x, y }) => `${x},${y}`),
  )
  const detonatedCenters = new Set<string>()
  const blastCenters: Point[] = []
  const clearedDebris = new Set<StaticSlot>()
  let includesCore = false

  while (pendingCenters.length > 0) {
    const blastCenter = pendingCenters.shift()
    if (!blastCenter) continue
    const centerKey = `${blastCenter.x},${blastCenter.y}`
    if (detonatedCenters.has(centerKey)) continue

    const isStation = stationKeys.has(centerKey)
    const explosiveSlot = state.statics.find(
      (slot) =>
        (isStation ? slot.data.type === 'powerStation' : slot.data.type === 'mine' || slot.data.type === 'core') &&
        isSameCell(slot.position, blastCenter),
    )
    if (!explosiveSlot) continue

    detonatedCenters.add(centerKey)
    blastCenters.push({ ...blastCenter })
    const isCore = explosiveSlot.data.type === 'core'
    includesCore ||= isCore
    state.statics = state.statics.filter(slot =>
      !isSameCell(slot.position, blastCenter) ||
      (isStation ? slot.data.type !== 'powerStation' : slot.data.type !== 'mine' && slot.data.type !== 'core'),
    )

    const blastCells = new Set(
      (isCore
        ? Core.getBlastCells(blastCenter, fieldSize)
        : Mine.getBlastCells(blastCenter, fieldSize)
      ).map(({ x, y }) => `${x},${y}`),
    )
    const isInBlast = (position: Point) =>
      blastCells.has(`${position.x},${position.y}`)

    state.players.forEach((slot, victimIndex) => {
      if (
        slot.data.lives <= 0 ||
        slot.isRespawning ||
        !isInBlast(slot.position)
      ) {
        return
      }

      const bodyPart = isCore
        ? Core.getPlayerDamageBodyPart(random)
        : Mine.getPlayerDamageBodyPart(random)
      damagePlayer(
        state,
        victimIndex,
        bodyPart,
        isCore ? Core.PLAYER_DAMAGE : Mine.PLAYER_DAMAGE,
        isStation ? undefined : explosiveSlot.ownerIndex,
      )
    })

    state.statics.forEach((slot) => {
      if (!isInBlast(slot.position)) return
      const key = `${slot.position.x},${slot.position.y}`
      if (slot.data.type === 'powerStation' && stationKeys.has(key)) return
      const isExplosive =
        slot.data.type === 'mine' || slot.data.type === 'core'
      if (isExplosive && (queuedCenters.has(key) || detonatedCenters.has(key))) {
        return
      }

      if (slot.data.currentHp === undefined) return
      // Only clear debris that existed before this individual blast.
      if (slot.data.currentHp === 0 && !isExplosive) {
        clearedDebris.add(slot)
        return
      }

      const damage = isCore
        ? Core.MIN_STATIC_DAMAGE +
          Math.floor(
            random() *
              (Core.MAX_STATIC_DAMAGE - Core.MIN_STATIC_DAMAGE + 1),
          )
        : Mine.STATIC_DAMAGE
      const object = damageStatic(state, slot, damage, isStation ? undefined : explosiveSlot.ownerIndex)
      if (isExplosive && object.currentHp === 0) {
        queuedCenters.add(key)
        pendingCenters.push({ ...slot.position })
      }
    })
  }

  state.statics = state.statics.filter(
    (slot) =>
      !clearedDebris.has(slot) &&
      !(
        (slot.data.type === 'mine' || slot.data.type === 'core') &&
        slot.data.currentHp === 0
      ),
  )
  if (blastCenters.length > 0) {
    state.explosionEffect = {
      centers: blastCenters,
      reaction: includesCore ? Core.BLAST_REACTION : Mine.BLAST_REACTION,
    }
    state.isBusy = true
  }
  endTurnIfCurrentPlayerUnavailable(state)
}

function detonateMineAt(
  state: GameState,
  center: Point,
  random: () => number,
): void {
  if (Mine.activeAt(state.statics, center)) detonateExplosives(state, [center], random)
  else endTurnIfCurrentPlayerUnavailable(state)
}

function detonateTimedCores(
  state: GameState,
  random: () => number,
  ignited: Point[],
): void {
  const expiredCores: Point[] = []
  state.statics.forEach((slot) => {
    if (slot.data.type !== 'core') return
    const remaining = slot.data.fuseTurnsRemaining
    if (remaining === undefined) {
      throw new Error('A core static must have a fuse timer.')
    }
    if (remaining <= 1) {
      expiredCores.push({ ...slot.position })
      slot.data.fuseTurnsRemaining = 0
      return
    }
    slot.data.fuseTurnsRemaining = remaining - 1
  })

  detonateExplosives(state, [...ignited, ...expiredCores], random, surroundedStations(state))
}

function dryOilPatches(state: GameState): void {
  state.statics.forEach((slot) => {
    if (slot.data.type !== 'oil') return
    const remaining = slot.data.fuseTurnsRemaining
    if (remaining === undefined) {
      throw new Error('An oil static must have a drying timer.')
    }
    slot.data.fuseTurnsRemaining = remaining - 1
  })
  state.statics = state.statics.filter(
    (slot) =>
      slot.data.type !== 'oil' || (slot.data.fuseTurnsRemaining ?? 0) > 0,
  )
}

// The first player or shot-blocking static in each firing direction is a target.
export function getShotTargets(
  state: GameState,
  itemIndex: number | null = state.activeItemIndex,
): ShotTarget[] {
  const slot = state.players[state.currentPlayerIndex]
  const item = itemIndex === null ? undefined : slot?.data.inventory[itemIndex]
  const { fieldSize } = state
  if (!slot || !item || itemIndex === null || !fieldSize) return []
  if (slot.data.lives <= 0 || getItemBlockReason(state, itemIndex)) return []

  const weapon = createItemFromJSON(item)
  if (weapon instanceof FloorMop) return weapon.getTargets(state)
  if (!(weapon instanceof Weapon)) return []

  const targets = weapon.getTargets({
    origin: slot.position,
    fieldSize,
    players: state.players.map((player, index) => ({
      position: player.position,
      lives: player.data.lives,
      isRespawning: player.isRespawning,
      isCurrentPlayer: index === state.currentPlayerIndex,
      isOpponent:
        index !== state.currentPlayerIndex &&
        (slot.controller !== 'ai' ||
          player.controller !== 'ai'),
    })),
    statics: state.statics.map((object) => ({
      position: object.position,
      currentHp: object.data.currentHp,
      blocksShots: createStaticFromJSON(object.data).blocksShots,
      isFire: object.data.type === 'fire',
    })),
  })

  if (weapon instanceof RocketLauncher) return targets
  if (weapon instanceof Hammer && slot.controller !== 'ai') {
    return [...targets, ...weapon.getWorkTargets(state)]
  }
  return targets.filter((target) => {
    if (target.kind === 'player') return true
    if (slot.controller === 'ai') return false
    return state.statics.some(
      (object) =>
        isSameCell(object.position, target.position) &&
        object.data.currentHp !== undefined,
    )
  })
}

function applyFireDamage(state: GameState): void {
  const slot = state.players[state.currentPlayerIndex]
  if (!slot || slot.isRespawning || slot.data.lives <= 0) return
  const burning = state.statics.find(({ data, position }) =>
    data.type === 'fire' && isSameCell(position, slot.position),
  )
  if (!burning) return

  state.fireStepEffect = { ...slot.position }
  damagePlayer(state, state.currentPlayerIndex, 'legs', 1, burning.ownerIndex)
}

function advanceTurn(state: GameState, random: () => number = Math.random): void {
  if (getGameResult(state)) return
  state.activeItemIndex = null
  let nextIndex: number | null = null
  for (let offset = 1; offset <= state.players.length; offset += 1) {
    const candidate =
      (state.currentPlayerIndex + offset) % state.players.length
    if (state.players[candidate].data.lives > 0) {
      nextIndex = candidate
      break
    }
  }
  if (nextIndex === null) return

  const startsNewRound = nextIndex <= state.currentPlayerIndex
  if (startsNewRound && state.treasure && state.turnNumber >= state.treasure.limit) {
    state.treasure.finished = true
    return
  }
  const ignited = startsNewRound ? advanceFire(state) : []
  if (startsNewRound) {
    state.statics = resolveFireLayers(state)
    state.turnNumber += 1
    dryOilPatches(state)
    Cannon.reload(state)
    advanceCataclysms(state, random)
    const flood = planFlood(state, random)
    if (flood) {
      state.flood = { ...flood, riders: {}, nextIndex, ignited }
      state.isBusy = true
      return
    }
    RatsNest.spawn(state)
  }
  startActivation(state, nextIndex, ignited, random)
}

function randomFreeCell(state: GameState, random: () => number, respawn = false) {
  const size = state.fieldSize
  if (!size) return
  const occupied = new Set(state.statics.map(s => s.position.y * size.columns + s.position.x))
  for (const p of state.players) {
    if (p.data.lives && !p.isRespawning) occupied.add(p.position.y * size.columns + p.position.x)
  }
  const free: Point[] = []
  for (let y = 0; y < size.rows; y++) {
    for (let x = 0; x < size.columns; x++) {
      if (!occupied.has(y * size.columns + x)) free.push({ x, y })
    }
  }
  if (!free.length && respawn) {
    for (let y = 0; y < size.rows; y++) for (let x = 0; x < size.columns; x++) {
      if (!getCellBlockReason(state, { x, y })) free.push({ x, y })
    }
  }
  return free[Math.floor(random() * free.length)]
}

function startActivation(state: GameState, nextIndex: number, ignited: Point[], random: () => number) {
  state.currentPlayerIndex = nextIndex
  const slot = state.players[state.currentPlayerIndex]
  if (slot.isRespawning) {
    state.cannonQueue = state.cannonQueue.filter(target => target.player !== nextIndex)
    delete slot.nextDrownRound
    const destination = state.pvpSeat !== undefined && slot.controller !== 'ai'
      ? randomFreeCell(state, random, true) : slot.spawnPosition
    if (!destination) {
      slot.data.lives = 0
      endTurnIfCurrentPlayerUnavailable(state)
      return
    }
    slot.position = { ...destination }
    slot.isRespawning = false
  }
  const player = Player.fromJSON(slot.data)
  player.resetMovePoints()
  player.refillItems()
  slot.data = player.toJSON()
  applyFireDamage(state)
  if (!slot.isRespawning && slot.data.lives > 0) applyDrowning(state)
  state.pendingCores = fleetVolleySize(state)
  if (state.pendingCores) state.isBusy = true
  detonateTimedCores(state, random, ignited)
  if (getGameResult(state)) {
    state.pendingCores = 0
    state.isBusy = !!state.explosionEffect
  }
  endTurnIfCurrentPlayerUnavailable(state)
}

function endTurnIfCurrentPlayerUnavailable(state: GameState): void {
  if (state.isBusy) return

  const currentPlayer = state.players[state.currentPlayerIndex]
  if (
    currentPlayer &&
    (currentPlayer.data.lives <= 0 || currentPlayer.isRespawning)
  ) {
    advanceTurn(state)
  }
}

function enterCell(state: GameState, target: Point, delta: Point, seed: number) {
  const index = state.currentPlayerIndex
  const slot = state.players[index]
  state.steps ??= {}
  state.steps[index] = (state.steps[index] ?? 0) + 1
  slot.position = target
  escapeWithChest(state, slot)
  applyFireDamage(state)
  if (state.statics.some(s => s.data.type === 'oil' && isSameCell(s.position, target))) {
    state.oilStepEffect = { ...target }
  }
  detonateMineAt(state, target, createSeededRandom(seed))
  if (state.isBusy || index !== state.currentPlayerIndex || slot.isRespawning || slot.data.lives <= 0) return
  continueOnIce(state, target, delta)
}

function continueOnIce(state: GameState, target: Point, delta: Point) {
  const next = Ice.next(state, target, delta)
  if (next && !getCellBlockReason(state, next)) {
    state.slide = { ...delta }
    state.isBusy = true
  }
}

function recordItemUse(state: GameState, name: string) {
  state.itemsUsed ??= {}
  const counts = state.itemsUsed[name] ??= {}
  const index = state.currentPlayerIndex
  counts[index] = (counts[index] ?? 0) + 1
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setPlayers(state, action: PayloadAction<PlayerSlot[]>) {
      state.players = action.payload.map((slot) => ({
        ...slot,
        controller: slot.controller ?? 'human',
        isRespawning: slot.isRespawning ?? false,
      }))
      state.currentPlayerIndex = Math.max(
        0,
        state.players.findIndex((slot) => slot.data.lives > 0),
      )
      state.turnNumber = 1
      state.cannonQueue = []
      delete state.cannonShot
      delete state.cannonWarning
      state.cataclysms = []
      if (state.stolenChests == null && state.pvpSeat === undefined) RatsNest.spawn(state)
      state.pendingCores = 0
      state.itemsUsed = {}
      state.steps = {}
      state.waterGenerated = 0
      state.fatalities = []
      state.activeItemIndex = null
      applyFireDamage(state)
      endTurnIfCurrentPlayerUnavailable(state)
    },
    setStatics(state, action: PayloadAction<{
      statics: StaticSlot[]
      ratRun: boolean
      survival?: GameState['survival']
      waterTemplates: Record<'water' | 'waterHole', StaticData>
    }>) {
      state.waterTemplates = action.payload.waterTemplates
      const { statics, ratRun } = action.payload
      if (action.payload.survival) state.survival = action.payload.survival
      else delete state.survival
      const cannon = statics.find(slot => slot.data.cannon)
      if (cannon) {
        state.cannonStats = { image: createStaticFromJSON(cannon.data).image, shots: {} }
      } else delete state.cannonStats
      state.stolenChests = ratRun ? 0 : null
      state.initialStationCount = PowerStation.countWorking(statics)
      state.statics = resolveFireLayers(state, statics)
    },
    setTurnsBeforeCataclysm(state, action: PayloadAction<number>) {
      state.turnsBeforeCataclysm = action.payload
    },
    setFieldSize(
      state,
      action: PayloadAction<{ columns: number; rows: number }>,
    ) {
      state.fieldSize = action.payload
    },
    slideStep(state, action: PayloadAction<number>) {
      const delta = state.slide
      if (!delta) return
      delete state.slide
      state.isBusy = false
      const target = getTarget(state, delta)
      if (target && !getCellBlockReason(state, target)) enterCell(state, target, delta, action.payload)
    },
    movePlayer: {
      reducer(
        state,
        action: PayloadAction<{
          delta: Point
          explosionSeed: number
        }>,
      ) {
        const { delta } = action.payload
        const target = getMoveTarget(state, delta)
        if (!target) return

        state.activeItemIndex = null

        const slot = state.players[state.currentPlayerIndex]
        const player = Player.fromJSON(slot.data)
        player.spendMovePoints(getMoveCost(state, target, player))
        slot.data = player.toJSON()
        enterCell(state, target, delta, action.payload.explosionSeed)
      },
      prepare(payload: { delta: Point }) {
        return {
          payload: {
            ...payload,
            explosionSeed: Math.random(),
          },
        }
      },
    },
    collectDoubloon(state, action: PayloadAction<{ position: Point; roll: number }>) {
      const { position, roll } = action.payload
      if (!state.treasure || state.activeItemIndex !== null || getChestBlockReason(state, position)) return
      const chest = state.statics.find(s => s.data.type === 'doubloonGenerator' && isSameCell(position, s.position))
      const destination = randomFreeCell(state, () => roll)
      if (!chest || !destination) return
      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(CHEST_OPEN_COST + player.itemUseWoundPenalty)
      slot.data = player.toJSON()
      state.treasure.scores[state.currentPlayerIndex]++
      chest.position = destination
    },
    openChest(state, action: PayloadAction<{ position: Point; item: ItemData }>) {
      const { position, item } = action.payload
      if (getChestBlockReason(state, position)) return

      const chestSlot = state.statics.find(
        (candidate) => candidate.data.type === 'chest' && isSameCell(candidate.position, position),
      )
      if (!chestSlot) return
      const chest = createStaticFromJSON(chestSlot.data)
      if (!(chest instanceof Chest) || chest.chest.remainingItems[0] !== item.name) return

      const playerSlot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(playerSlot.data)
      player.spendMovePoints(CHEST_OPEN_COST + player.itemUseWoundPenalty)
      player.inventory = [...player.inventory, createItemFromJSON(item).toJSON()]
      chest.takeItem()
      playerSlot.data = player.toJSON()
      chestSlot.data = chest.toJSON()
    },
    discardItem(state, action: PayloadAction<number>) {
      const index = action.payload
      if (!canDiscardItem(state, index)) return
      const slot = state.players[state.currentPlayerIndex]
      const player = Player.fromJSON(slot.data)
      player.inventory = player.inventory.filter((_, i) => i !== index)
      player.spendMovePoints(DISCARD_COST)
      slot.data = player.toJSON()
      state.activeItemIndex = null
    },
    equipArmor(state, action: PayloadAction<number>) {
      const slot = state.players[state.currentPlayerIndex]
      const index = action.payload
      const itemData = slot?.data.inventory[index]
      if (
        !slot ||
        !itemData ||
        state.isBusy ||
        getItemBlockReason(state, index)
      ) {
        return
      }

      const item = createItemFromJSON(itemData)
      if (!(item instanceof Armor)) return
      if (
        slot.data.armor?.some(
          (equippedArmor) =>
            equippedArmor.name === item.name &&
            item.bodyParts.some((part) =>
              equippedArmor.bodyParts.includes(part),
            ),
        )
      ) {
        return
      }

      const player = Player.fromJSON(slot.data)
      const useCost = item.stats.useCost + player.itemUseWoundPenalty
      if (!player.canMove(useCost)) return

      player.spendMovePoints(useCost)
      recordItemUse(state, item.name)
      player.armor.push({
        name: item.name,
        bodyParts: [...item.bodyParts],
        durability: item.stats.durability,
      })
      slot.data = {
        ...player.toJSON(),
        inventory: slot.data.inventory.filter((_, itemIndex) => itemIndex !== index),
      }
      state.activeItemIndex = null
    },
    installStatic(
      state,
      action: PayloadAction<{ position: Point; data: StaticData; oilDrops?: Point[] }>,
    ) {
      const { position, data } = action.payload
      const slot = state.players[state.currentPlayerIndex]
      const itemIndex = state.activeItemIndex
      const isProjectile = data.type === 'oil' ||
        (itemIndex !== null && slot?.data.inventory[itemIndex]?.type === 'fireGun')
      if (
        !slot ||
        itemIndex === null ||
        !getStaticInstallerPlacementTargets(
          isProjectile ? { ...state, isBusy: false } : state,
        ).some((target) =>
          isSameCell(target, position),
        )
      ) {
        return
      }

      const item = createItemFromJSON(slot.data.inventory[itemIndex])
      if (!(item instanceof StaticInstaller) || item instanceof CoreThrower) {
        return
      }
      if (data.type !== item.staticType) {
        throw new Error(
          `Cannot install static "${data.type}" with item "${item.name}".`,
        )
      }
      const positions = item instanceof OilTanker ? action.payload.oilDrops : [position]
      if (!positions || (item instanceof OilTanker && positions.length !== OilTanker.DROPS)) return

      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(item.stats.useCost + player.itemUseWoundPenalty)
      item.spendCharge()
      recordItemUse(state, item.name)
      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, index) => index !== itemIndex)
          : slot.data.inventory.map((data, index) =>
              index === itemIndex ? item.toJSON() : data,
            )
      slot.data = { ...player.toJSON(), inventory }
      state.activeItemIndex = null
      if (item instanceof FireGun && state.fieldSize) {
        for (const flame of FireGun.getFlames(slot.position, position, state.fieldSize)) {
          let level = flame.level
          for (const [victimIndex, victim] of state.players.entries()) {
            if (victim.isRespawning || victim.data.lives <= 0 ||
                !isSameCell(victim.position, flame.position)) continue
            level = 1
            damagePlayer(state, victimIndex, 'body', item.stats.playerDamage ?? 1, state.currentPlayerIndex)
          }
          const existing = state.statics.find((object) =>
            object.data.type === 'fire' && isSameCell(object.position, flame.position),
          )
          if (existing) {
            existing.data.fireLevel = Math.max(existing.data.fireLevel ?? 1, level)
            existing.data.unfueledRounds = 0
          } else {
            state.statics.push({
              position: flame.position,
              ownerIndex: state.currentPlayerIndex,
              data: { ...data, fireLevel: level, unfueledRounds: 0 },
            })
          }
        }
        state.statics = resolveFireLayers(state)
        return
      }
      positions.forEach((staticPosition) => {
        if (item.type === 'matches') {
          const index = state.statics.findIndex((slot) =>
            slot.data.type === 'fire' && isSameCell(slot.position, staticPosition),
          )
          if (index !== -1) {
            const flame = state.statics[index]
            flame.data.fireLevel = (flame.data.fireLevel ?? 1) + 1
            flame.data.unfueledRounds = 0
            return
          }
        }
        if (item instanceof OilTanker) {
          placeOil(state, staticPosition, data)
          return
        }

        state.statics.push({
          data: { ...data },
          position: staticPosition,
          ownerIndex: state.currentPlayerIndex,
        })
      })
      state.statics = resolveFireLayers(state)
    },
    throwCore(
      state,
      action: PayloadAction<{
        target: Point
        landing: Point
        position: Point
        data: StaticData
        fuseTurnsRemaining: number
      }>,
    ) {
      const { target, landing, position, data, fuseTurnsRemaining } = action.payload
      const slot = state.players[state.currentPlayerIndex]
      const index = state.activeItemIndex
      if (
        !slot ||
        index === null ||
        !state.isBusy ||
        data.type !== 'core' ||
        fuseTurnsRemaining < 1
      ) {
        return
      }

      const item = createItemFromJSON(slot.data.inventory[index])
      if (!(item instanceof CoreThrower) || getItemBlockReason(state, index)) {
        return
      }

      const placementState = { ...state, isBusy: false }
      if (
        !getStaticInstallerPlacementTargets(placementState, index).some(
          (candidate) => isSameCell(candidate, target),
        )
      ) {
        return
      }

      const isAvailableCell = (candidate: Point) =>
        !!state.fieldSize &&
        candidate.x >= 0 &&
        candidate.y >= 0 &&
        candidate.x < state.fieldSize.columns &&
        candidate.y < state.fieldSize.rows &&
        !state.players.some(
          (other) =>
            other.data.lives > 0 &&
            !other.isRespawning &&
            isSameCell(other.position, candidate),
        ) &&
        !state.statics.some((other) => isSameCell(other.position, candidate))
      if (!isAvailableCell(landing)) return

      const bounceTargets = getCoreBounceTargets(placementState, landing)
      if (
        bounceTargets.length
          ? !bounceTargets.some((candidate) => isSameCell(candidate, position))
          : !isSameCell(landing, position)
      ) {
        return
      }

      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(item.stats.useCost + player.itemUseWoundPenalty)
      item.spendCharge()
      recordItemUse(state, item.name)
      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, itemIndex) => itemIndex !== index)
          : slot.data.inventory.map((itemData, itemIndex) =>
              itemIndex === index ? item.toJSON() : itemData,
            )
      slot.data = { ...player.toJSON(), inventory }
      state.activeItemIndex = null
      state.statics.push({
        data: { ...data, fuseTurnsRemaining },
        ownerIndex: state.currentPlayerIndex,
        position,
      })
      state.statics = resolveFireLayers(state)
    },
    useMapTeleport(
      state,
      action: PayloadAction<{ delta: Point }>,
    ) {
      const slot = state.players[state.currentPlayerIndex]
      const index = state.activeItemIndex
      if (!slot || index === null || state.isBusy) return

      const itemData = slot.data.inventory[index]
      if (!itemData) return
      const item = createItemFromJSON(itemData)
      if (!(item instanceof MapTeleport) || getItemBlockReason(state, index)) {
        return
      }

      const destination = getMapTeleportTargets(state, index).find(
        (position) =>
          position.x === slot.position.x + action.payload.delta.x * 3 &&
          position.y === slot.position.y + action.payload.delta.y * 3,
      )
      if (!destination) return

      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(
        item.stats.useCost + player.itemUseWoundPenalty,
      )
      item.spendCharge()
      recordItemUse(state, item.name)
      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, itemIndex) => itemIndex !== index)
          : slot.data.inventory.map((data, itemIndex) =>
              itemIndex === index ? item.toJSON() : data,
            )
      slot.data = { ...player.toJSON(), inventory }
      slot.position = destination
      continueOnIce(state, destination, action.payload.delta)
      if (
        state.statics.some(
          (staticSlot) =>
            staticSlot.data.type === 'oil' &&
            isSameCell(staticSlot.position, destination),
        )
      ) {
        state.oilStepEffect = { ...destination }
      }
      state.activeItemIndex = null
    },
    activateStairs(
      state,
      action: PayloadAction<{ playerIndex: number; destination: Point }>,
    ) {
      const { playerIndex, destination } = action.payload
      const slot = state.players[playerIndex]
      if (
        state.isBusy ||
        !slot ||
        slot.data.lives <= 0 ||
        slot.isRespawning ||
        !Stairs.isValidDestination(state, slot.position, destination, playerIndex)
      ) return

      slot.position = destination
      state.isBusy = true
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
      if (!state.isBusy) endTurnIfCurrentPlayerUnavailable(state)
    },
    floodTile(state, action: PayloadAction<{ pathIndex: number; step: number }>) {
      landWater(state, action.payload.pathIndex, action.payload.step)
    },
    finishFlood(state, action: PayloadAction<number>) {
      if (!state.flood) return
      const { nextIndex, ignited } = state.flood
      delete state.flood
      state.isBusy = false
      RatsNest.spawn(state)
      startActivation(state, nextIndex, ignited, createSeededRandom(action.payload))
    },
    landVolley(state, action: PayloadAction<{
      data: StaticData
      shots: { position: Point; fuseTurnsRemaining: number }[]
    }>) {
      const { data, shots } = action.payload
      if (!state.pendingCores || data.type !== 'core') return
      for (const { position, fuseTurnsRemaining } of shots) {
        state.statics.push({ data: { ...data, fuseTurnsRemaining }, position })
      }
      state.pendingCores = 0
    },
    clearExplosionEffect(state) {
      state.explosionEffect = null
      state.isBusy = state.pendingCores > 0
      endTurnIfCurrentPlayerUnavailable(state)
    },
    clearMovementRestorationEffect(state) {
      state.movementRestorationEffect = null
      state.isBusy = false
      endTurnIfCurrentPlayerUnavailable(state)
    },
    clearOilStepEffect(state) {
      state.oilStepEffect = null
    },
    clearFireStepEffect(state) {
      state.fireStepEffect = null
    },
    cannonImpact(state, action: PayloadAction<{
      item: ItemData
      hits?: RocketHit[]
      oil?: StaticData
      drops?: Point[]
      seed: number
    }>) {
      const shot = state.cannonShot
      if (!shot || shot.weapon !== action.payload.item.name) return
      delete state.cannonShot
      const { item, hits, oil, drops, seed } = action.payload
      const weapon = createItemFromJSON(item)
      const random = createSeededRandom(seed)
      if (weapon instanceof RocketLauncher) {
        weapon.explode(state, shot.to, random, hits, 'cannon')
      } else if (weapon instanceof OilTanker && oil && drops) {
        for (const point of drops) placeOil(state, point, oil)
        state.statics = resolveFireLayers(state)
      } else if (weapon instanceof Rifle) {
        const hit = hits?.[0]
        if (hit) damagePlayer(state, hit.index, hit.part, weapon.stats.playerDamage, 'cannon')
        else {
          const wall = state.statics.find(s => isSameCell(s.position, shot.to) &&
            s.data.currentHp && createStaticFromJSON(s.data).blocksShots)
          if (wall) {
            damageStatic(state, wall, weapon.rollDamage(random), 'cannon')
          }
        }
      }
    },
    rocketEvent(state, action: PayloadAction<RocketEvent>) {
      if (state.isBusy) RazeGun.applyEvent(state, action.payload)
    },
    finishImpact(state, action: PayloadAction<number>) {
      const centers = state.statics.filter(({ data }) =>
        (data.type === 'mine' || data.type === 'core') && data.currentHp === 0,
      ).map(({ position }) => position)
      if (centers.length) detonateExplosives(state, centers, createSeededRandom(action.payload))
      else {
        state.isBusy = false
        endTurnIfCurrentPlayerUnavailable(state)
      }
    },
    // Every shot spends its cost and charge once, including misses.
    applyShot(
      state,
      action: PayloadAction<{
        target: Point
        damage: number
        kind: 'static' | 'player'
        bodyPart?: BodyPart | null
        healedBodyPart?: BodyPart | null
        buildTemplate?: StaticData
        explosionSeed?: number
        rocketHits?: RocketHit[]
      }>,
    ) {
      const slot = state.players[state.currentPlayerIndex]
      const index = state.activeItemIndex
      if (!slot || index === null) return

      const item = createItemFromJSON(slot.data.inventory[index])
      if (item instanceof FloorMop) {
        if (getItemBlockReason(state, index) || !item.useAt(state, action.payload.target)) return
      } else if (!(item instanceof Weapon)) return
      if (item instanceof Hammer && action.payload.kind === 'static') {
        const { target, damage, buildTemplate } = action.payload
        if (!item.getWorkTargets(state).some((job) => isSameCell(job.position, target))) return
        if (!item.performWork(state, target, damage, buildTemplate)) return
      }
      item.spendCharge()
      recordItemUse(state, item.name)
      const player = Player.fromJSON(slot.data)
      player.spendMovePoints(
        item.stats.useCost + player.itemUseWoundPenalty,
      )
      if (item instanceof RumBottle && action.payload.healedBodyPart) {
        player.healBodyPart(action.payload.healedBodyPart, item.healValue)
      }
      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, itemIndex) => itemIndex !== index)
          : slot.data.inventory.map((data, itemIndex) =>
              itemIndex === index ? item.toJSON() : data,
            )
      slot.data = {
        ...player.toJSON(),
        inventory,
      }
      if (item.chargesPerGame === 0 || getItemBlockReason(state, index)) {
        state.activeItemIndex = null
      }

      const { target, damage, bodyPart } = action.payload
      if (item instanceof RazeGun || item instanceof FloorMop) return
      if (item instanceof RocketLauncher) {
        item.explode(state, target, createSeededRandom(action.payload.explosionSeed ?? 0), action.payload.rocketHits)
        return
      }
      if (item instanceof Hammer && action.payload.kind === 'static') return
      if (action.payload.kind === 'player') {
        const victimIndex = state.players.findIndex(
          (candidate) =>
            candidate.data.lives > 0 &&
            !candidate.isRespawning &&
            candidate.position.x === target.x &&
            candidate.position.y === target.y,
        )
        if (victimIndex !== -1 && bodyPart) {
          damagePlayer(state, victimIndex, bodyPart, item.stats.playerDamage, state.currentPlayerIndex)
        }
        endTurnIfCurrentPlayerUnavailable(state)
        return
      }

      const targetSlot = state.statics.find(
        ({ data, position }) =>
          position.x === target.x &&
          position.y === target.y &&
          data.currentHp !== undefined &&
          createStaticFromJSON(data).blocksShots,
      )
      if (targetSlot) {
        damageStatic(state, targetSlot, damage, state.currentPlayerIndex)
      }
    },
    useHealingItem(state, action: PayloadAction<BodyPart>) {
      const slot = state.players[state.currentPlayerIndex]
      const index = state.activeItemIndex
      if (!slot || index === null || state.isBusy) return

      const itemData = slot.data.inventory[index]
      if (!itemData) return
      const item = createItemFromJSON(itemData)
      if (!(item instanceof HealingItem) || getItemBlockReason(state, index)) {
        return
      }

      const player = Player.fromJSON(slot.data)
      const useCost = item.stats.useCost + player.itemUseWoundPenalty
      if (!player.healBodyPart(action.payload, item.stats.healValue)) return

      item.spendCharge()
      recordItemUse(state, item.name)
      player.spendMovePoints(useCost)
      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, itemIndex) => itemIndex !== index)
          : slot.data.inventory.map((data, itemIndex) =>
              itemIndex === index ? item.toJSON() : data,
            )
      slot.data = {
        ...player.toJSON(),
        inventory,
      }
      state.activeItemIndex = null
    },
    useMovementRestorer(state, action: PayloadAction<number>) {
      const slot = state.players[state.currentPlayerIndex]
      const index = action.payload
      const itemData = slot?.data.inventory[index]
      if (!slot || !itemData || state.isBusy || getItemBlockReason(state, index)) {
        return
      }

      const item = createItemFromJSON(itemData)
      if (!(item instanceof MovementRestorer)) return

      const player = Player.fromJSON(slot.data)
      if (player.currentMovePoints >= player.maxMovePoints) return

      const useCost = item.stats.useCost + player.itemUseWoundPenalty
      if (!player.canMove(useCost)) return
      player.spendMovePoints(useCost)
      player.restoreMovePoints(item.stats.restoreMovePoints)
      item.spendCharge()
      recordItemUse(state, item.name)

      const inventory =
        item.chargesPerGame === 0
          ? slot.data.inventory.filter((_, itemIndex) => itemIndex !== index)
          : slot.data.inventory.map((data, itemIndex) =>
              itemIndex === index ? item.toJSON() : data,
            )
      slot.data = {
        ...player.toJSON(),
        inventory,
      }
      state.activeItemIndex = null
      state.isBusy = true
      state.movementRestorationEffect = { ...slot.position }
    },
    stompNest(state, action: PayloadAction<Point>) {
      if (!RatsNest.canStomp(state, action.payload) || getGameResult(state)) return
      const nest = state.statics.find(s => s.data.type === 'ratsNest' && isSameCell(s.position, action.payload))
      if (!nest?.data.currentHp) return
      nest.data.currentHp = 0
      state.players[state.currentPlayerIndex].data.currentMovePoints = 0
      damagePlayer(state, state.currentPlayerIndex, 'legs', 1)
      endTurnIfCurrentPlayerUnavailable(state)
    },
    performRatAction(state, action: PayloadAction<Parameters<typeof interactRat>[1]>) {
      if (state.isBusy || !state.players[state.currentPlayerIndex]?.rat) return
      const usedItem = interactRat(state, action.payload)
      if (usedItem) recordItemUse(state, usedItem)
    },
    endTurn(state) {
      if (!state.players.length || state.isBusy) return

      advanceTurn(state)
    },
  },
})

export const {
  cannonImpact,
  floodTile,
  finishFlood,
  stompNest,
  performRatAction,
  landVolley,
  setPlayers,
  setStatics,
  setFieldSize,
  setTurnsBeforeCataclysm,
  movePlayer,
  slideStep,
  activateStairs,
  selectItem,
  setBusy,
  clearExplosionEffect,
  clearMovementRestorationEffect,
  clearOilStepEffect,
  clearFireStepEffect,
  installStatic,
  throwCore,
  useMapTeleport,
  openChest,
  collectDoubloon,
  equipArmor,
  discardItem,
  applyShot,
  rocketEvent,
  finishImpact,
  useHealingItem,
  useMovementRestorer,
  endTurn,
} = gameSlice.actions
function surroundedStations(state: GameState) {
  if (!state.fieldSize || !state.initialStationCount) return []
  return PowerStation.surrounded(state.statics, state.fieldSize,
    slot => createStaticFromJSON(slot.data).isPassable)
}

// Resolve placement and repair only once their animation has released the field.
export default function gameReducer(previous: GameState | undefined, action: UnknownAction): GameState {
  const next = resolveAction(previous, action)
  if (!next.burnedChests?.length || next === previous) return next
  return createNextState(next, draft => {
    while (draft.burnedChests?.length) {
      const position = randomFreeCell(draft, Math.random)
      if (!position) return
      draft.statics.push({ position, data: draft.burnedChests.pop()! })
    }
    delete draft.burnedChests
  })
}

function resolveAction(previous: GameState | undefined, action: UnknownAction): GameState {
  let state = gameSlice.reducer(previous, action)
  if (previous && !setPlayers.match(action) && state.players.length &&
      (previous.players !== state.players || state.cannonQueue.length) &&
      (state.cannonQueue.length || state.statics.some(s => s.data.cannon))) {
    state = createNextState(state, draft => {
      if (previous.players !== state.players) Cannon.detect(previous, draft)
      if (draft.cannonQueue.length && !getGameResult(draft)) Cannon.fireNext(draft, Math.random)
    })
  }
  if (state.isBusy || !state.players.length || !state.initialStationCount ||
    (previous?.statics === state.statics && !previous.isBusy && !setPlayers.match(action))) return state
  const stations = surroundedStations(state)
  if (!stations.length) return state
  return createNextState(state, draft => {
    detonateExplosives(draft, [], Math.random, stations)
  })
}
