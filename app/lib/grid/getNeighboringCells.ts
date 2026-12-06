import type { Point } from '../../shared/types'

export default function getNeighboringCells(
  point: Point,
  fieldSize: { columns: number; rows: number },
  occupiedCells: readonly Point[] = [],
  onlyFree = false,
): Point[] {
  const candidates = [
    { x: point.x - 1, y: point.y },
    { x: point.x + 1, y: point.y },
    { x: point.x, y: point.y - 1 },
    { x: point.x, y: point.y + 1 },
  ].filter(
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
