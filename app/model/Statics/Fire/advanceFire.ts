import type { StaticSlot } from '../StaticObject/types'
import type { Point } from '../../../shared/types'
import type { GameState } from '../../../store/gameSlice/types'
import damageStatic from '../StaticObject/damageStatic'

const key = ({ x, y }: Point) => `${x},${y}`

// Resolve only the flames present at the start of this round.
export default function advanceFire(state: GameState): Point[] {
  const { statics } = state
  const flames = statics.filter(({ data }) => data.type === 'fire')
  if (!flames.length) return []
  const burning = new Set(flames.map(({ position }) => key(position)))
  const oil = statics.filter(({ data }) => data.type === 'oil')
  const explosives: Point[] = []
  const destroyed = new Set<StaticSlot>()
  for (const flame of flames) {
    const { position, data } = flame
    let fueled = false
    for (const slot of statics) {
      if (slot === flame) break
      if (slot.position.x !== position.x || slot.position.y !== position.y) continue
      if (slot.data.type === 'oil') fueled = true
      if (slot.data.currentHp === undefined) continue
      if (slot.data.currentHp === 0) {
        destroyed.add(slot)
        continue
      }
      const object = damageStatic(state, slot, 5, flame.ownerIndex)
      fueled = true
      if (object.currentHp === 0) {
        if (object.type === 'mine' || object.type === 'core') {
          explosives.push({ ...position })
        } else {
          destroyed.add(slot)
        }
      }
    }

    for (const patch of oil) {
      const neighbor = patch.position
      if (Math.abs(neighbor.x - position.x) > 1 || Math.abs(neighbor.y - position.y) > 1) continue
      if (burning.has(key(neighbor))) continue
      burning.add(key(neighbor))
      statics.push({
        ownerIndex: flame.ownerIndex,
        position: { ...neighbor },
        data: { ...data, fireLevel: 1, unfueledRounds: 0 },
      })
    }

    data.unfueledRounds = fueled ? 0 : (data.unfueledRounds ?? 0) + 1
    if (fueled) data.fireLevel = Math.min(3, (data.fireLevel ?? 1) + 1)
    if (data.unfueledRounds >= 2) {
      data.unfueledRounds = 0
      data.fireLevel = (data.fireLevel ?? 1) - 1
    }
    if (data.fireLevel === 0) destroyed.add(flame)
  }
  for (let i = statics.length - 1; i >= 0; i--) {
    if (destroyed.has(statics[i])) statics.splice(i, 1)
  }
  return explosives
}
