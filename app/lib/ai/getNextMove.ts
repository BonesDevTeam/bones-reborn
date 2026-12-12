import { createItemFromJSON } from '../../model/Items/Item/createItem'
import Player from '../../model/Characters/Player/Player'
import Stairs from '../../model/Statics/Stairs/Stairs'
import Weapon from '../../model/Items/Weapon/Weapon'
import { createStaticFromJSON } from '../../model/Statics/StaticObject/createStatic'
import type { GameState } from '../../store/gameSlice/types'
import type { Point } from '../../shared/types'
import type { ItemTargetingContext } from '../../model/Items/Item/types'

const DIRECTIONS: Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
]

interface ReachableCell {
  position: Point
  firstStep: Point | null
  distance: number
}

type MoveMode = 'approach' | 'escape' | 'stairs'

export interface AiMovePlan {
  delta: Point | null
  stairsTarget?: Point
}

function getCellKey({ x, y }: Point): string {
  return `${x},${y}`
}

function getDistance(first: Point, second: Point): number {
  return Math.abs(first.x - second.x) + Math.abs(first.y - second.y)
}

function getFleeStep(
  reachableCells: ReachableCell[],
  opponents: GameState['players'],
): Point | null {
  let safestNode = reachableCells[0]
  let safestDistance = Math.min(
    ...opponents.map((opponent) =>
      getDistance(reachableCells[0].position, opponent.position),
    ),
  )

  for (const node of reachableCells.slice(1)) {
    const distance = Math.min(
      ...opponents.map((opponent) =>
        getDistance(node.position, opponent.position),
      ),
    )
    if (distance > safestDistance) {
      safestNode = node
      safestDistance = distance
    }
  }

  return safestNode.firstStep
}

function canHitOpponentFrom(
  state: GameState,
  origin: Point,
  weapon: Weapon,
  shotObstacles: ItemTargetingContext['statics'],
): boolean {
  const shooterIndex = state.currentPlayerIndex
  const shooter = state.players[shooterIndex]
  if (!state.fieldSize || !shooter) return false

  const targets = weapon.getTargets({
    origin,
    fieldSize: state.fieldSize,
    players: state.players.map((slot, index) => ({
      position: index === shooterIndex ? origin : slot.position,
      lives: slot.data.lives,
      isRespawning: slot.isRespawning,
      isCurrentPlayer: index === shooterIndex,
      isOpponent:
        index !== shooterIndex &&
        (shooter.controller !== 'ai' || slot.controller !== 'ai'),
    })),
    statics: shotObstacles,
  })

  return targets.some((target) => target.kind === 'player')
}

export default function getNextMove(
  state: GameState,
  mode: MoveMode = 'approach',
  stairsTarget?: Point,
): AiMovePlan {
  const { fieldSize, currentPlayerIndex, players, statics } = state
  const currentPlayer = players[currentPlayerIndex]
  if (!fieldSize || currentPlayer?.controller !== 'ai') return { delta: null }

  const opponents = players.filter(
    (slot) =>
      slot.controller !== 'ai' &&
      slot.data.lives > 0 &&
      !slot.isRespawning,
  )
  if (!opponents.length) return { delta: null }

  const blockedCells = new Set(
    statics
      .filter((slot) => !createStaticFromJSON(slot.data).isPassable)
      .map((slot) => getCellKey(slot.position)),
  )
  const shotObstacles = statics.map((slot) => ({
    position: slot.position,
    blocksShots: createStaticFromJSON(slot.data).blocksShots,
    isFire: slot.data.type === 'fire',
  }))
  const occupiedCells = new Set(
    players.flatMap((slot, index) =>
      index !== currentPlayerIndex &&
      slot.data.lives > 0 &&
      !slot.isRespawning
        ? [getCellKey(slot.position)]
        : [],
    ),
  )
  const isWalkable = ({ x, y }: Point) =>
    x >= 0 &&
    y >= 0 &&
    x < fieldSize.columns &&
    y < fieldSize.rows &&
    !blockedCells.has(getCellKey({ x, y })) &&
    !occupiedCells.has(getCellKey({ x, y }))
  const origin = currentPlayer.position
  const queue: ReachableCell[] = [
    { position: origin, firstStep: null, distance: 0 },
  ]
  const visited = new Set([getCellKey(origin)])

  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index]
    for (const direction of DIRECTIONS) {
      const position = {
        x: node.position.x + direction.x,
        y: node.position.y + direction.y,
      }
      const key = getCellKey(position)
      if (visited.has(key) || !isWalkable(position)) continue

      queue.push({
        position,
        firstStep: node.firstStep ?? direction,
        distance: node.distance + 1,
      })
      visited.add(key)
    }
  }

  const goalCells = new Set(
    opponents.flatMap((opponent) =>
      DIRECTIONS
        .map((direction) => ({
          x: opponent.position.x + direction.x,
          y: opponent.position.y + direction.y,
        }))
        .filter(isWalkable)
        .map(getCellKey),
    ),
  )

  if (mode === 'stairs') {
    if (!stairsTarget || !Stairs.isActive(state, stairsTarget)) return { delta: null }
    return {
      delta:
        queue.find(
          (node) => getCellKey(node.position) === getCellKey(stairsTarget),
        )?.firstStep ?? null,
    }
  }

  if (mode === 'approach') {
    const activeItemIndex = state.activeItemIndex
    const activeItem =
      activeItemIndex === null
        ? undefined
        : currentPlayer.data.inventory[activeItemIndex]
    const item = activeItem ? createItemFromJSON(activeItem) : null
    const player = Player.fromJSON(currentPlayer.data)
    const weapon =
      item instanceof Weapon &&
      item.canUse &&
      (currentPlayer.data.currentMovePoints ?? 0) >=
        item.stats.useCost + player.itemUseWoundPenalty
        ? item
        : null
    if (!weapon) return { delta: null }

    const shootingCells = new Set(
      queue
        .filter((node) =>
          canHitOpponentFrom(state, node.position, weapon, shotObstacles),
        )
        .map((node) => getCellKey(node.position)),
    )
    return {
      delta:
        queue.find((node) => shootingCells.has(getCellKey(node.position)))
          ?.firstStep ?? null,
    }
  }

  const nearestPlayerCell = queue.find((node) =>
    goalCells.has(getCellKey(node.position)),
  )
  const nearestPlayerDistance = nearestPlayerCell
    ? nearestPlayerCell.distance + 1
    : Infinity
  const stairsCells = new Set(
    statics
      .filter((slot) => slot.data.type === 'stairs' && Stairs.isActive(state, slot.position))
      .map((slot) => getCellKey(slot.position)),
  )
  const nearestStairsCell = queue.find((node) =>
    stairsCells.has(getCellKey(node.position)),
  )

  if (
    nearestStairsCell &&
    nearestPlayerDistance < nearestStairsCell.distance
  ) {
    return {
      delta: nearestStairsCell.firstStep,
      stairsTarget: nearestStairsCell.position,
    }
  }

  return { delta: getFleeStep(queue, opponents) }
}
