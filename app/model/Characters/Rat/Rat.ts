import type { GameState } from '../../../store/gameSlice/types'
import type { PlayerSlot } from '../Player/types'
import type { Point } from '../../../shared/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import { createStaticFromJSON } from '../../Statics/StaticObject/createStatic'
import { cellKey, ratSprite } from '../../Statics/RatsNest/RatsNest'
import Stairs from '../../Statics/Stairs/Stairs'
import { ratTeeth } from './ratTeeth'
import damagePlayer from '../Player/damagePlayer'

type Bite = { kind: 'bite' | 'bitePlayer'; index: number }

type RatAction =
  | { kind: 'move'; delta: Point }
  | Bite
  | { kind: 'pass'; index: number }
  | { kind: 'pickup' }
  | { kind: 'wait' }

const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

export function planRatAction(state: GameState): RatAction {
  const slot = state.players[state.currentPlayerIndex]
  const size = state.fieldSize
  if (!slot.rat || !size || !slot.data.currentMovePoints) return { kind: 'wait' }
  const { position: start, rat } = slot
  const goals = new Set<string>()
  const blocked = new Set<string>()
  const obstacles = new Map<string, Bite>()
  state.statics.forEach(({ position, data }, index) => {
    const key = cellKey(position)
    if (rat.carriers && data.type === 'stairs' && Stairs.isActive(state, position)) {
      goals.add(key)
    }
    if (!rat.carriers && data.name === 'chest' &&
      !state.statics.slice(index + 1).some(s => cellKey(s.position) === key)) {
      for (const neighbor of getNeighboringCells(position, size)) goals.add(cellKey(neighbor))
    }
    if (createStaticFromJSON(data).isPassable) return
    if (data.currentHp && data.type !== 'ratsNest') obstacles.set(key, { kind: 'bite', index })
    else blocked.add(key)
  })

  if (rat.carriers) {
    // A chest can visit each carrier only once, even across rounds.
    const recipient = state.players.findIndex((p, i) =>
      p.rat && !p.rat.carriers && p.data.lives > 0 && !p.isRespawning &&
      distance(start, p.position) === 1 && !rat.carriers?.includes(i))
    if (recipient >= 0) return { kind: 'pass', index: recipient }
  }
  if (!rat.carriers && goals.has(cellKey(start))) return { kind: 'pickup' }
  if (!goals.size) return { kind: 'wait' }
  for (const [index, other] of state.players.entries()) {
    if (other.data.lives <= 0 || other.isRespawning) continue
    const key = cellKey(other.position)
    if (other.controller === 'ai') blocked.add(key)
    else obstacles.set(key, { kind: 'bitePlayer', index })
  }

  // Exhaust all walkable routes before considering destructible obstacles.
  for (const chew of [false, true]) {
    const seen = new Set([cellKey(start)])
    const queue: { point: Point; first?: Point }[] = [{ point: start }]
    for (let i = 0; i < queue.length; i++) {
      const { point, first } = queue[i]
      for (const next of getNeighboringCells(point, size)) {
        const key = cellKey(next)
        if (seen.has(key) || blocked.has(key) || (!chew && obstacles.has(key))) continue
        seen.add(key)
        const step = first ?? next
        if (goals.has(key)) {
          const bite = obstacles.get(cellKey(step))
          if (bite) return bite
          return { kind: 'move', delta: { x: step.x - start.x, y: step.y - start.y } }
        }
        queue.push({ point: next, first: step })
      }
    }
  }
  return { kind: 'wait' }
}

function setCargo(slot: PlayerSlot, carriers?: number[]) {
  if (!slot.rat) return
  slot.rat.carriers = carriers
  slot.data.image = ratSprite(!!carriers)
}

export function escapeWithChest(state: GameState, slot: PlayerSlot) {
  if (!slot.rat?.carriers || slot.data.lives <= 0 || state.stolenChests == null ||
    !Stairs.isActive(state, slot.position)) return
  state.stolenChests++
  setCargo(slot)
  // Preserve slot indices without recording a combat death.
  slot.data.lives = 0
}

export function interactRat(state: GameState, action: Exclude<RatAction, { kind: 'move' | 'wait' }>) {
  const slot = state.players[state.currentPlayerIndex]
  if (!slot.rat || state.stolenChests == null || !slot.data.currentMovePoints) return
  slot.data.currentMovePoints--
  switch (action.kind) {
    case 'pickup':
      setCargo(slot, [state.currentPlayerIndex])
      break
    case 'pass':
      setCargo(state.players[action.index], [...(slot.rat.carriers ?? []), action.index])
      setCargo(slot)
      escapeWithChest(state, state.players[action.index])
      break
    case 'bitePlayer':
      damagePlayer(state, action.index, 'legs', ratTeeth.playerDamage, state.currentPlayerIndex)
      return ratTeeth.name
    case 'bite': {
      const wall = state.statics[action.index]
      const object = createStaticFromJSON(wall.data)
      object.takeDamage(ratTeeth.damage)
      wall.data = object.toJSON()
      return ratTeeth.name
    }
  }
}
