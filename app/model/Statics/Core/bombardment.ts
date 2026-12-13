import type { Point } from '../../../shared/types'
import type { GameState } from '../../../store/gameSlice/types'
import randomElement from '../../../lib/randomElement/randomElement'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'

export const DEFAULT_TURNS_BEFORE_CATACLYSM = 25

export function volleySize(round: number, turnsBeforeCataclysm: number) {
  return Math.max(0, Math.ceil((round - turnsBeforeCataclysm) / 2))
}

const key = ({ x, y }: Point) => `${x},${y}`

export function occupiedCells(state: GameState) {
  return new Set([
    ...state.statics.map(({ position }) => key(position)),
    ...state.players.filter((slot) => slot.data.lives > 0 && !slot.isRespawning)
      .map(({ position }) => key(position)),
  ])
}

export function scatterCore(target: Point, size: NonNullable<GameState['fieldSize']>, occupied: Set<string>) {
  let landing = target
  for (let i = 0; i < 3; i++) {
    const direction = Math.floor(Math.random() * 9)
    const x = landing.x + direction % 3 - 1
    const y = landing.y + Math.floor(direction / 3) - 1
    if (x >= 0 && y >= 0 && x < size.columns && y < size.rows && !occupied.has(key({ x, y }))) {
      landing = { x, y }
    }
  }
  return landing
}

export function coreFuse(state: GameState) {
  const alive = state.players.filter((slot) => slot.data.lives > 0).length
  return alive * (1 + Math.floor(Math.random() * 3))
}

export function planVolley(state: GameState) {
  const shots: { path: Point[]; position: Point; fuseTurnsRemaining: number }[] = []
  const size = state.fieldSize
  if (!size) return shots
  const occupied = occupiedCells(state)
  const free: Point[] = []
  const edge: Point[] = []
  for (let y = 0; y < size.rows; y++) {
    for (let x = 0; x < size.columns; x++) {
      if (!occupied.has(key({ x, y }))) free.push({ x, y })
      if (!x || !y || x === size.columns - 1 || y === size.rows - 1) edge.push({ x, y })
    }
  }
  while (shots.length < state.pendingCores && free.length) {
    const target = randomElement(free)!
    const landing = scatterCore(target, size, occupied)
    const bounce = randomElement(getNeighboringCells(landing, size, [], false, 8)
      .filter((cell) => !occupied.has(key(cell))))
    const position = bounce ?? landing
    const from = randomElement(edge.filter((cell) => key(cell) !== key(landing))) ?? landing
    shots.push({
      path: bounce ? [from, landing, bounce] : [from, landing],
      position,
      fuseTurnsRemaining: coreFuse(state),
    })
    occupied.add(key(position))
    free.splice(free.findIndex((cell) => key(cell) === key(position)), 1)
  }
  return shots
}
