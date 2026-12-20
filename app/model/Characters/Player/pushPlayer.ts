import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import { createStaticFromJSON } from '../../Statics/StaticObject/createStatic'
import Mine from '../../Statics/Mine/Mine'
import Ice from '../../Statics/Ice/Ice'
import damagePlayer from './damagePlayer'
import { escapeWithChest } from '../Rat/Rat'

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y

export function canPushTo(state: GameState, next: Point) {
  const { x, y } = next
  const size = state.fieldSize
  return !!size && x >= 0 && y >= 0 && x < size.columns && y < size.rows &&
    !state.players.some(p => p.data.lives > 0 && !p.isRespawning && same(p.position, next)) &&
    !state.statics.some(s => same(s.position, next) && !createStaticFromJSON(s.data).isPassable)
}

export function pushPlayer(state: GameState, index: number, next: Point) {
  if (!canPushTo(state, next)) return
  const player = state.players[index]
  const delta = { x: next.x - player.position.x, y: next.y - player.position.y }
  while (true) {
    const stack = state.statics.filter(s => same(s.position, next))
    player.position = next
    escapeWithChest(state, player)
    const mine = Mine.activeAt(stack, next)
    if (mine) mine.data.currentHp = 0
    const fire = stack.find((s) => s.data.type === 'fire')
    if (fire) {
      state.fireStepEffect = next
      damagePlayer(state, index, 'legs', 1, fire.ownerIndex)
    }
    if (mine || player.isRespawning || player.data.lives <= 0) return
    const following = Ice.next(state, next, delta)
    if (!following || !canPushTo(state, following)) return
    next = following
  }
}
