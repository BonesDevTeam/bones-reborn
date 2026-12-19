import RangedWeapon from '../RangedWeapon/RangedWeapon'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import type { BodyPart } from '../../Characters/Player/types'
import damagePlayer from '../../Characters/Player/damagePlayer'
import { createStaticFromJSON } from '../../Statics/StaticObject/createStatic'
import { rollBodyPartByWeight } from '../Weapon/bodyPartRoll'

const splashWeights = { head: 0, body: 3, arms: 3, legs: 2 }

export type RocketHit = { index: number; position: Point; part: BodyPart }

export default class RocketLauncher extends RangedWeapon {
  readonly type = 'rocketLauncher'
  private readonly blastRadius = 1

  get infoStats() {
    return { ...this.stats, blastDiameter: 2 * this.blastRadius + 1 }
  }

  getTargets({ origin, fieldSize, players }: ItemTargetingContext): ShotTarget[] {
    const { radius, minDamage, maxDamage } = this.stats
    return [
      { x: origin.x, y: origin.y - radius },
      { x: origin.x + radius, y: origin.y },
      { x: origin.x, y: origin.y + radius },
      { x: origin.x - radius, y: origin.y },
    ].filter(({ x, y }) =>
      x >= 0 && y >= 0 && x < fieldSize.columns && y < fieldSize.rows,
    ).map((position): ShotTarget => {
      const occupied = players.some((p) => p.lives > 0 && !p.isRespawning &&
        p.position.x === position.x && p.position.y === position.y)
      return { position, kind: occupied ? 'player' : 'static', minDamage, maxDamage }
    })
  }

  private inBlast(point: Point, center: Point) {
    return Math.abs(point.x - center.x) <= this.blastRadius &&
      Math.abs(point.y - center.y) <= this.blastRadius
  }

  rollHits(state: GameState, center: Point, random = Math.random) {
    const hits: RocketHit[] = []
    state.players.forEach((slot, index) => {
      if (!this.inBlast(slot.position, center) || slot.isRespawning || slot.data.lives <= 0) return
      const direct = slot.position.x === center.x && slot.position.y === center.y
      const part = rollBodyPartByWeight(direct ? this.stats.bodyPartWeights : splashWeights, random)
      if (part) hits.push({ index, position: slot.position, part })
    })
    return hits
  }

  explode(state: GameState, center: Point, random: () => number, hits = this.rollHits(state, center, random),
    owner: number | 'cannon' | null = state.currentPlayerIndex) {
    for (const { index, part } of hits) {
      damagePlayer(state, index, part, this.stats.playerDamage, owner ?? undefined)
    }

    state.statics = state.statics.filter(({ position, data }) =>
      !this.inBlast(position, center) || data.currentHp !== 0 || data.type === 'mine' || data.type === 'core',
    )
    for (const slot of state.statics) {
      if (!this.inBlast(slot.position, center) || !slot.data.currentHp) continue
      const object = createStaticFromJSON(slot.data)
      const diagonal = slot.position.x !== center.x && slot.position.y !== center.y
      const damage = this.rollDamage(random)
      object.takeDamage(diagonal ? Math.round(damage * 0.7) : damage)
      slot.data = object.toJSON()
    }
  }
}
