import fields from '../../api/fields/[id]/mockFields'
import randomField, { randomFieldCapacity } from '../../api/fields/[id]/maps/randomField'
import ratRun from '../../api/fields/[id]/maps/ratRun'
import { RAT_MAP_OPTIONS } from './boardingMaps'

const isRatMap = (id: string) => RAT_MAP_OPTIONS.some(map => map.id === id)

export function pvpPreviewId(id: string, seed: number, total: number) {
  if (id === 'random') return `pvp-random-${seed}-${total}`
  return id
}

export function pvpCapacity(id: string, seed: number, layout?: string) {
  if (id === 'random') return randomFieldCapacity
  if (id === 'custom') return layout ? layout.split('.').length - 1 : 0
  const field = pvpField(id, seed, 0)
  const occupied = new Set(field.cells.filter(cell => cell.objects.some(o => o.kind === 'static'))
    .map(cell => cell.y * field.grid.columns + cell.x))
  return field.grid.columns * field.grid.rows - occupied.size
}

export function pvpField(id: string, seed: number, total: number) {
  if (id === 'random') return randomField(id, seed, total, 0)
  if (isRatMap(id)) return ratRun(id)
  return fields[id]
}
