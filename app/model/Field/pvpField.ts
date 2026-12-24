import fields from '../../api/fields/[id]/mockFields'
import randomField from '../../api/fields/[id]/maps/randomField'
import ratRun from '../../api/fields/[id]/maps/ratRun'
import { RAT_MAP_OPTIONS } from './boardingMaps'

export function pvpField(id: string, seed: number, total: number) {
  if (id === 'random') return randomField(id, seed, total, 0)
  if (RAT_MAP_OPTIONS.some(map => map.id === id)) return ratRun(id, seed, 3)
  return fields[id]
}
