import MeleeWeapon from '../MeleeWeapon/MeleeWeapon'
import getTargetsInRange from '../Item/getTargetsInRange'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'
import type { GameState } from '../../../store/gameSlice/types'
import type { StaticData } from '../../Statics/StaticObject/types'
import type { Point } from '../../../shared/types'

export default class Hammer extends MeleeWeapon {
  readonly type = 'hammer'
  private readonly missChance = 0.5

  get infoStats() {
    const { minDamage, maxDamage, ...stats } = this.stats
    return {
      ...stats,
      repair: { min: minDamage, max: maxDamage },
      missChance: this.missChance,
      buildsSmallBox: true,
      patchesHoles: true,
    }
  }

  rollBodyPart(distance: number, random = Math.random) {
    return random() < this.missChance ? null : super.rollBodyPart(distance, random)
  }

  getTargets(context: ItemTargetingContext) {
    return getTargetsInRange(context, this.stats, 1, false)
  }

  private workAt(state: GameState, point: Point) {
    const here = (p: Point) => p.x === point.x && p.y === point.y
    if (state.players.some((p) => p.data.lives > 0 && !p.isRespawning && here(p.position))) return null
    const stack = state.statics.filter((slot) => here(slot.position))
    const top = stack[stack.length - 1]
    if (!top) return { work: 'boards' as const }
    if (top.data.type === 'waterHole') return { work: 'patch' as const, top }
    if (top.data.type === 'boards') return { work: 'box' as const, top }
    const { currentHp, maxHp } = top.data
    if (currentHp === undefined || maxHp === undefined || currentHp >= maxHp) return null
    return { work: 'repair' as const, top, currentHp, maxHp }
  }

  getWorkTargets(state: GameState): ShotTarget[] {
    const origin = state.players[state.currentPlayerIndex].position
    if (!state.fieldSize) return []
    const targets: ShotTarget[] = []
    for (const position of getNeighboringCells(origin, state.fieldSize)) {
      const job = this.workAt(state, position)
      if (!job) continue
      const missing = job.work === 'repair' ? job.maxHp - job.currentHp : 0
      targets.push({
        position, work: job.work, kind: 'static',
        minDamage: Math.min(missing, this.stats.minDamage),
        maxDamage: Math.min(missing, this.stats.maxDamage),
      })
    }
    return targets
  }

  performWork(state: GameState, position: Point, amount: number, template?: StaticData) {
    const job = this.workAt(state, position)
    if (!job) return false
    if (job.work === 'patch') {
      if (template?.type !== 'boards') return false
      job.top.data = { ...template }
    } else if (job.work === 'repair') {
      job.top.data.currentHp = Math.min(job.maxHp, job.currentHp + amount)
    } else {
      if (!template || template.type !== job.work) return false
      if (job.work === 'box') job.top.data = { ...template }
      else state.statics.push({ position, data: { ...template } })
    }
    return true
  }
}
