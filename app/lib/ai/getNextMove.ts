import { createStaticFromJSON } from '../../model/Statics/StaticObject/createStatic'
import type { GameState } from '../../store/gameSlice/types'
import type { Point } from '../../shared/types'

const DIRECTIONS: Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
]

function getCellKey({ x, y }: Point): string {
  return `${x},${y}`
}

export default function getNextMove(
  state: GameState,
  shouldFlee = false,
): Point | null {
  const { fieldSize, currentPlayerIndex, players, statics } = state
  const currentPlayer = players[currentPlayerIndex]
  if (!fieldSize || currentPlayer?.controller !== 'ai') return null

  const opponents = players.filter(
    (slot) =>
      slot.controller !== 'ai' &&
      slot.data.lives > 0 &&
      !slot.isRespawning,
  )
  if (!opponents.length) return null

  const blockedCells = new Set(
    statics
      .filter((slot) => !createStaticFromJSON(slot.data).isPassable)
      .map((slot) => getCellKey(slot.position)),
  )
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
  const queue: { position: Point; firstStep: Point | null }[] = [
    { position: origin, firstStep: null },
  ]
  const visited = new Set([getCellKey(origin)])

  if (shouldFlee) {
    const distanceToNearestOpponent = (position: Point) =>
      Math.min(
        ...opponents.map(
          ({ position: opponentPosition }) =>
            Math.abs(position.x - opponentPosition.x) +
            Math.abs(position.y - opponentPosition.y),
        ),
      )
    let safestNode = queue[0]
    let safestDistance = distanceToNearestOpponent(origin)

    for (let index = 0; index < queue.length; index += 1) {
      const node = queue[index]
      for (const direction of DIRECTIONS) {
        const position = {
          x: node.position.x + direction.x,
          y: node.position.y + direction.y,
        }
        const key = getCellKey(position)
        if (visited.has(key) || !isWalkable(position)) continue

        const firstStep = node.firstStep ?? direction
        const nextNode = { position, firstStep }
        const distance = distanceToNearestOpponent(position)
        if (distance > safestDistance) {
          safestNode = nextNode
          safestDistance = distance
        }

        visited.add(key)
        queue.push(nextNode)
      }
    }

    return safestNode.firstStep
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
  if (!goalCells.size || goalCells.has(getCellKey(origin))) return null

  for (let index = 0; index < queue.length; index += 1) {
    const node = queue[index]
    for (const direction of DIRECTIONS) {
      const position = {
        x: node.position.x + direction.x,
        y: node.position.y + direction.y,
      }
      const key = getCellKey(position)
      if (visited.has(key) || !isWalkable(position)) continue

      const firstStep = node.firstStep ?? direction
      if (goalCells.has(key)) return firstStep

      visited.add(key)
      queue.push({ position, firstStep })
    }
  }

  return null
}
