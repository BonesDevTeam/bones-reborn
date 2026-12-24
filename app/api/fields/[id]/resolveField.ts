import mockFields from './mockFields'
import { MAX_SAILORS } from '../../../model/Field/limits'
import randomField, { randomFieldCapacity } from './maps/randomField'
import ratRun from './maps/ratRun'

export function resolveField(id: string) {
  if (['rats', 'narrows', 'smugglers', 'ratBastion', 'ratFlagship'].includes(id)) return ratRun(id)
  const rats = /^(?:rats|narrows|smugglers|ratBastion|ratFlagship)-(\d{1,10})-([1-9]|10)$/.exec(id)
  if (rats) return ratRun(id, Number(rats[1]), Number(rats[2]))
  const arena = /^pvp-random-(\d{1,10})-([1-9]\d{0,2})$/.exec(id)
  if (arena && Number(arena[2]) <= randomFieldCapacity) {
    return randomField(id, Number(arena[1]), Number(arena[2]), 0)
  }
  const layout = /^random-(\d{1,10})-([1-9]\d*)$/.exec(id)
  if (layout && Number(layout[2]) <= MAX_SAILORS) {
    return randomField(id, Number(layout[1]), Number(layout[2]))
  }
  return mockFields[id]
}
