import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import type { StaticSlot } from '../StaticObject/types'
import { createStaticFromJSON } from '../StaticObject/createStatic'
import damageStatic from '../StaticObject/damageStatic'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import { canPushTo, pushPlayer } from '../../Characters/Player/pushPlayer'
import damagePlayer from '../../Characters/Player/damagePlayer'

const key = ({ x, y }: Point) => `${x},${y}`

export function applyDrowning(state: GameState) {
  const slot = state.players[state.currentPlayerIndex]
  if (!state.statics.some(s => s.data.type === 'water' && key(s.position) === key(slot.position))) {
    delete slot.nextDrownRound
    return
  }
  slot.nextDrownRound ??= state.turnNumber + 1
  if (state.turnNumber < slot.nextDrownRound) return
  const hp = slot.data.bodyPartHp
  const part = hp.legs > 0 ? 'legs' : hp.body > 1 ? 'body' : 'arms'
  slot.nextDrownRound = state.turnNumber + 2
  damagePlayer(state, state.currentPlayerIndex, part, 1)
}

export function planFlood(state: GameState, random: () => number) {
  const size = state.fieldSize
  const holes = state.statics.filter(s => s.data.type === 'waterHole')
  if (!size || !holes.length) return

  const wet = new Set<string>()
  const walls = new Map<string, StaticSlot>()
  const reserved = new Set<string>()
  const paths: Point[][] = []
  for (const s of state.statics) {
    if (s.data.type === 'water') wet.add(key(s.position))
    else if (s.data.type === 'fire' || !createStaticFromJSON(s.data).isPassable) {
      walls.set(key(s.position), s)
    }
  }

  for (const hole of holes) {
    let pool = (hole.data.waterPool ?? 0) + 2
    const queue = [hole.position]
    const parent = new Map<string, Point>()
    const seen = new Set([key(hole.position)])
    const shore: Point[] = []
    const barriers: StaticSlot[] = []
    // Only follow connected water. Diagonals never let a leak cross a wall.
    for (let i = 0; i < queue.length; i++) {
      for (const next of getNeighboringCells(queue[i], size)) {
        const id = key(next)
        if (seen.has(id) || reserved.has(id)) continue
        seen.add(id)
        parent.set(id, queue[i])
        const wall = walls.get(id)
        if (wall) {
          if (wall.data.currentHp) barriers.push(wall)
        } else if (wet.has(id)) queue.push(next)
        else shore.push(next)
      }
    }

    while (pool && shore.length) {
      const [position] = shore.splice(Math.floor(random() * shore.length), 1)
      reserved.add(key(position))
      const path = [position]
      let previous = parent.get(key(position))
      while (previous) {
        path.push(previous)
        previous = parent.get(key(previous))
      }
      paths.push(path.reverse())
      pool--
    }

    const capacity = queue.length
    hole.data.waterCapacity = capacity
    hole.data.waterPool = Math.min(pool, capacity)
    if (pool < capacity) continue
    for (let i = 0; i < 2 && barriers.length; i++) {
      const [wall] = barriers.splice(Math.floor(random() * barriers.length), 1)
      const object = damageStatic(state, wall, 5)
      if (object.isPassable) walls.delete(key(wall.position))
    }
  }

  return { holes: holes.map(h => ({ ...h.position })), paths }
}

export function landWater(state: GameState, pathIndex: number, step: number) {
  const flood = state.flood
  const path = flood?.paths[pathIndex]
  if (!flood || !path || !path[step] || step < 1 || !state.waterTemplates) return
  const position = path[step]
  const last = step === path.length - 1
  const source = path[0]
  if (last) {
    if (state.statics.some(s => s.data.type === 'water' && key(s.position) === key(position))) return
    state.statics.push({ position: { ...position }, data: { ...state.waterTemplates.water } })
    state.waterGenerated = (state.waterGenerated ?? 0) + 1
  }
  // Move with this wave only, including through turns and shared path segments.
  const rider = flood.riders[pathIndex]
  if (rider !== undefined) {
    const slot = state.players[rider]
    const occupied = state.players.some(p => {
      const cell = p.isRespawning ? p.spawnPosition : p.position
      return p.data.lives > 0 && cell && key(cell) === key(position)
    })
    if (!occupied && slot.data.lives > 0 && !slot.isRespawning &&
        key(slot.position) === key(path[step - 1])) {
      slot.position = { ...position }
      return
    }
    delete flood.riders[pathIndex]
  }
  for (const [index, slot] of state.players.entries()) {
    if (slot.data.lives <= 0 || slot.isRespawning) continue
    const { x, y } = slot.position
    if (x !== position.x || y !== position.y) continue
    if (!last) {
      if (!Object.values(flood.riders).includes(index)) flood.riders[pathIndex] = index
      return
    }
    const horizontal = Math.abs(x - source.x) >= Math.abs(y - source.y)
    const dx = horizontal ? Math.sign(x - source.x) : 0
    const dy = horizontal ? 0 : Math.sign(y - source.y)
    const reserved = new Set(flood.paths.map(route => key(route[route.length - 1])))
    const next = [
      { x: x + dx, y: y + dy },
      { x: x + dy, y: y - dx },
      { x: x - dy, y: y + dx },
      { x: x - dx, y: y - dy },
    ].find(point => !reserved.has(key(point)) &&
      canPushTo(state, point) && !state.players.some(p =>
      p.isRespawning && p.spawnPosition && key(p.spawnPosition) === key(point)))
    if (!next) {
      slot.nextDrownRound ??= state.turnNumber + 1
      continue
    }
    pushPlayer(state, index, next)
    delete slot.nextDrownRound
    if (state.statics.some(s => s.data.type === 'mine' && s.data.currentHp === 0 &&
      key(s.position) === key(next))) flood.ignited.push(next)
  }
}
