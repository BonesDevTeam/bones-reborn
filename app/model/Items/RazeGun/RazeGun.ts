import RangedWeapon from '../RangedWeapon/RangedWeapon'
import type { ItemTargetingContext } from '../Item/types'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import type { BodyPart } from '../../Characters/Player/types'
import { createStaticFromJSON } from '../../Statics/StaticObject/createStatic'
import damagePlayer from '../../Characters/Player/damagePlayer'
import Player from '../../Characters/Player/Player'
import Mine from '../../Statics/Mine/Mine'

export type RocketEvent =
  | { kind: 'static'; position: Point; damage: number; at: number }
  | { kind: 'player'; position: Point; index: number; part: BodyPart; at: number }
  | { kind: 'push'; position: Point; index: number; direction: Point; at: number }

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y
const CELL_COST = 10
const PLAYER_COST = 30

export default class RazeGun extends RangedWeapon {
  readonly type = 'razeGun'
  private readonly pushDistance = 2

  get infoStats() {
    return {
      ...this.stats,
      minDamage: undefined,
      maxDamage: undefined,
      penetrationRange: this.stats.radius,
      pushDistance: this.pushDistance,
    }
  }

  getTargets(context: ItemTargetingContext) {
    return super.getTargets(context).map((target) => {
      if (target.kind === 'player') return target
      const distance = Math.abs(context.origin.x - target.position.x) +
        Math.abs(context.origin.y - target.position.y)
      const hp = context.statics.find((s) => s.blocksShots && same(s.position, target.position))?.currentHp
      const damage = Math.min(hp ?? Infinity, (this.stats.radius - distance) * CELL_COST)
      return { ...target, minDamage: damage, maxDamage: damage }
    }).filter((target) => target.maxDamage > 0)
  }

  plan(state: GameState, target: Point) {
    const origin = state.players[state.currentPlayerIndex].position
    const direction = { x: Math.sign(target.x - origin.x), y: Math.sign(target.y - origin.y) }
    const events: RocketEvent[] = []
    const interval = this.bullet?.timePerCell ?? 100
    let energy = this.stats.radius * CELL_COST
    let end = origin
    for (let step = 1; energy > 0 && state.fieldSize; step++) {
      const x = origin.x + direction.x * step
      const y = origin.y + direction.y * step
      if (x < 0 || y < 0 || x >= state.fieldSize.columns || y >= state.fieldSize.rows) break
      const position = { x, y }
      const stack = state.statics.filter((s) => same(s.position, position))
      if (stack.some((s) => s.data.type === 'fire' && s.data.fireLevel === 3)) break
      end = position
      energy -= CELL_COST
      const at = step * interval
      const index = state.players.findIndex((p) =>
        p.data.lives > 0 && !p.isRespawning && same(p.position, position))
      if (index !== -1) {
        const part = this.rollBodyPart(step)
        if (!part) continue
        events.push({ kind: 'player', position, index, part, at })
        // Only a surviving target needs to be pushed. Preview damage on a copy.
        const victim = Player.fromJSON(state.players[index].data)
        if (victim.takeDamage(part, 1)) continue
        energy -= PLAYER_COST
        for (let i = 0; i < this.pushDistance; i++) {
          events.push({
            kind: 'push', index, direction, at: at + (2 + i) * interval,
            position: { x: x + i * direction.x, y: y + i * direction.y },
          })
        }
        continue
      }
      const obstacle = stack.find((s) => (s.data.currentHp ?? 0) > 0)
      if (!obstacle || energy <= 0) continue
      const damage = Math.min(obstacle.data.currentHp!, energy)
      events.push({ kind: 'static', position, damage, at })
      energy -= Math.floor(damage * 0.3)
    }
    return { end, events: events.sort((a, b) => a.at - b.at) }
  }

  static applyEvent(state: GameState, event: RocketEvent) {
    if (event.kind === 'static') {
      const slot = state.statics.find((s) =>
        same(s.position, event.position) && (s.data.currentHp ?? 0) > 0)
      if (!slot) return
      const object = createStaticFromJSON(slot.data)
      object.takeDamage(event.damage)
      slot.data = object.toJSON()
      return
    }
    const player = state.players[event.index]
    if (!player || player.isRespawning || player.data.lives <= 0 ||
        !same(player.position, event.position)) return
    if (event.kind === 'player') {
      damagePlayer(state, event.index, event.part, 1, state.currentPlayerIndex)
      return
    }
    const x = event.position.x + event.direction.x
    const y = event.position.y + event.direction.y
    const size = state.fieldSize
    if (!size || x < 0 || y < 0 || x >= size.columns || y >= size.rows) return
    const next = { x, y }
    if (state.players.some((p) => p.data.lives > 0 && !p.isRespawning && same(p.position, next))) return
    const stack = state.statics.filter((s) => same(s.position, next))
    if (stack.some((s) => !createStaticFromJSON(s.data).isPassable)) return
    player.position = next
    const mine = Mine.activeAt(stack, next)
    if (mine) mine.data.currentHp = 0
    const fire = stack.find((s) => s.data.type === 'fire')
    if (fire) {
      state.fireStepEffect = next
      damagePlayer(state, event.index, 'legs', 1, fire.ownerIndex)
    }
  }
}
