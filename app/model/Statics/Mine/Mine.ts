import StaticObject from '../StaticObject/StaticObject'
import type { BodyPart } from '../../Characters/Player/types'
import type { Point } from '../../../shared/types'
import type { ReactionConfig } from '../../Animation/types'
import { rollBodyPartByWeight } from '../../Items/Weapon/bodyPartRoll'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'

export default class Mine extends StaticObject {
  static activeAt(statics: import('../StaticObject/types').StaticSlot[], center: Point) {
    for (let i = statics.length - 1; i >= 0; i--) {
      const slot = statics[i]
      if (slot.position.x !== center.x || slot.position.y !== center.y) continue
      if (slot.data.type === 'oil') return
      if (slot.data.type === 'mine') return slot
    }
  }

  static readonly BLAST_RADIUS = 1
  static readonly PLAYER_DAMAGE = 1
  static readonly STATIC_DAMAGE = 20
  static readonly PLAYER_DAMAGE_BODY_PART_WEIGHTS: Record<BodyPart, number> = {
    head: 5,
    arms: 10,
    body: 25,
    legs: 60,
  }
  static readonly BLAST_REACTION: ReactionConfig = {
    name: 'explosion',
    image: '/assets/Animation/Reactions/Images/explosion.png',
    frames: 7,
    timeForFrame: 75,
    splashRange: Mine.BLAST_RADIUS,
  }

  static getPlayerDamageBodyPart(random: () => number = Math.random): BodyPart {
    const bodyPart = rollBodyPartByWeight(
      Mine.PLAYER_DAMAGE_BODY_PART_WEIGHTS,
      random,
    )
    if (!bodyPart) {
      throw new Error('Mine damage body-part weights must be greater than zero.')
    }
    return bodyPart
  }

  readonly type = 'mine'

  static getBlastCells(
    center: Point,
    fieldSize: { columns: number; rows: number },
  ): Point[] {
    const centerIsInField =
      center.x >= 0 &&
      center.y >= 0 &&
      center.x < fieldSize.columns &&
      center.y < fieldSize.rows

    return [
      ...(centerIsInField ? [center] : []),
      ...getNeighboringCells(
        center,
        fieldSize,
        [],
        false,
        8,
        Mine.BLAST_RADIUS,
      ),
    ]
  }

  get state(): string {
    return this.currentHp === 0 ? 'zero' : 'full'
  }

  get isPassable(): boolean {
    return true
  }

  get blocksShots(): boolean {
    return false
  }
}
