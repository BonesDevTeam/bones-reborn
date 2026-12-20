import DamagedStaticObject from '../StaticObject/DamagedStaticObject'
import Stairs from '../Stairs/Stairs'
import type { StaticData } from '../StaticObject/types'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'

export interface CannonTarget {
  from: Point
  player: number
}

export interface CannonShot {
  from: Point
  to: Point
  weapon: NonNullable<StaticData['cannon']>['weapon']
}

const distance = (a: Point, b: Point) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))

export default class Cannon extends DamagedStaticObject {
  readonly type = 'cannon'
  readonly cannon: NonNullable<StaticData['cannon']>

  constructor(data: StaticData) {
    super(data)
    if (!data.cannon) throw new Error('Missing cannon configuration')
    this.cannon = data.cannon
  }

  get image() {
    return this.currentHp && !this.cannon.ammo ? this.images.empty : super.image
  }

  toJSON(): StaticData {
    return { ...super.toJSON(), cannon: { ...this.cannon } }
  }

  static reload(state: GameState) {
    for (const { data } of state.statics) {
      const gun = data.cannon
      if (!gun || !data.currentHp || !gun.cooldown) continue
      gun.cooldown--
      if (!gun.cooldown) gun.ammo = gun.magazine
    }
  }

  static detect(previous: GameState, state: GameState) {
    const warnings = new Map<string, { name: string; position: Point }>()
    state.players.forEach((slot, player) => {
      const before = previous.players[player]
      if (!before || slot.controller === 'ai' || slot.isRespawning || slot.data.lives <= 0 ||
          (!before.isRespawning && !distance(before.position, slot.position))) return
      if (state.slide && player === state.currentPlayerIndex) return
      if (Stairs.canTravel(state, slot.position, player)) return
      for (const { data, position } of state.statics) {
        const gun = data.cannon
        if (!gun?.ammo || !data.currentHp) continue
        const was = before.isRespawning ? Infinity : distance(before.position, position)
        const now = distance(slot.position, position)
        if ((was > gun.maxRange + 1 && now === gun.maxRange + 1) ||
            (was < gun.minRange - 1 && now === gun.minRange - 1)) {
          warnings.set(`${position.x},${position.y}`, { name: data.displayName, position: { ...position } })
        }
        if (before.isRespawning || now < gun.minRange || now > gun.maxRange) continue
        if (!state.cannonQueue.some(target => target.player === player && !distance(target.from, position))) {
          state.cannonQueue.push({ from: { ...position }, player })
        }
      }
    })
    if (warnings.size) state.cannonWarning = [...warnings.values()]
  }

  static fireNext(state: GameState, random: () => number) {
    if (state.isBusy || state.slide || !state.fieldSize) return
    while (state.cannonQueue.length) {
      const { from, player } = state.cannonQueue.shift()!
      const victim = state.players[player]
      const data = state.statics.find(s => s.data.cannon && !distance(from, s.position))?.data
      const gun = data?.cannon
      if (!data?.currentHp || !gun?.ammo || !victim || victim.data.lives <= 0 || victim.isRespawning) continue
      let to = victim.position
      const range = distance(from, to)
      if (range < gun.minRange || range > gun.maxRange) continue
      if (data.currentHp <= (data.maxHp ?? 0) / 2) {
        const nearby = getNeighboringCells(to, state.fieldSize, [], false, 8)
        to = nearby[Math.floor(random() * nearby.length)] ?? to
      }
      gun.ammo--
      const shots = state.cannonStats?.shots
      if (shots) shots[gun.weapon] = (shots[gun.weapon] ?? 0) + 1
      if (!gun.ammo) gun.cooldown = gun.reload
      state.cannonShot = { from: { ...from }, to: { ...to }, weapon: gun.weapon }
      state.isBusy = true
      return
    }
  }
}
