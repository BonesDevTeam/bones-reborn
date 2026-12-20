import type { Combatant, GameState } from '../../../store/gameSlice/types'
import recordFatality from '../../Field/recordFatality'
import { createStaticFromJSON } from './createStatic'
import type { StaticSlot } from './types'

export default function damageStatic(
  state: GameState, slot: StaticSlot, amount: number, owner?: Combatant,
) {
  const object = createStaticFromJSON(slot.data)
  if (!object.currentHp) return object
  object.takeDamage(amount)
  slot.data = object.toJSON()
  if (object.currentHp === 0 && slot.data.cannon) recordFatality(state, 'cannon', owner)
  return object
}
