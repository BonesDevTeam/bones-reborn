import type { Point } from '../../shared/types'

export type NeighborCount = 4 | 8

export default function getNeighboringCells(
  point: Point,
  fieldSize: { columns: number; rows: number },
  occupiedCells: readonly Point[] = [],
  onlyFree = false,
  neighborCount: NeighborCount = 4,
  radius = 1, // The distance from the center point to consider for neighboring cells
): Point[] {
  if (!Number.isInteger(radius) || radius < 0) {
    throw new RangeError('Neighbor radius must be a non-negative integer.')
  }

  const offsets: Point[] = []
  for (let distance = 1; distance <= radius; distance += 1) {
    if (distance === 1) {
      offsets.push(
        { x: -1, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: -1 },
        { x: 0, y: 1 },
      )
      if (neighborCount === 8) {
        offsets.push(
          { x: -1, y: -1 },
          { x: 1, y: -1 },
          { x: -1, y: 1 },
          { x: 1, y: 1 },
        )
      }
      continue
    }

    for (let y = -distance; y <= distance; y += 1) {
      for (let x = -distance; x <= distance; x += 1) {
        const xDistance = Math.abs(x)
        const yDistance = Math.abs(y)
        const isOnRing =
          neighborCount === 4
            ? xDistance + yDistance === distance
            : Math.max(xDistance, yDistance) === distance
        if (isOnRing) offsets.push({ x, y })
      }
    }
  }

  const candidates = offsets
    .map(({ x, y }) => ({ x: point.x + x, y: point.y + y }))
    .filter(
      ({ x, y }) =>
        x >= 0 && y >= 0 && x < fieldSize.columns && y < fieldSize.rows,
    )

  if (!onlyFree) return candidates

  return candidates.filter(
    (candidate) =>
      !occupiedCells.some(
        (occupied) => occupied.x === candidate.x && occupied.y === candidate.y,
      ),
  )
}
