import StaticObject from '../StaticObject/StaticObject'
import type { BodyPart } from '../../Characters/Player/types'
import type { Point } from '../../../shared/types'
import type { ReactionConfig } from '../../Animation/types'
import { rollBodyPartByWeight } from '../../Items/Weapon/bodyPartRoll'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'

export default class Core extends StaticObject {
  static readonly BLAST_RADIUS = 2
  static readonly PLAYER_DAMAGE = 1
  static readonly MIN_STATIC_DAMAGE = 16
  static readonly MAX_STATIC_DAMAGE = 25
  static readonly PLAYER_DAMAGE_BODY_PART_WEIGHTS: Record<BodyPart, number> = {
    head: 1,
    arms: 2,
    body: 3,
    legs: 2,
  }
  static readonly BLAST_REACTION: ReactionConfig = {
    name: 'explosion',
    image: '/assets/Animation/Reactions/Images/explosion.png',
    frames: 7,
    timeForFrame: 75,
    splashRange: Core.BLAST_RADIUS,
  }

  readonly type = 'core'

  static getPlayerDamageBodyPart(random: () => number = Math.random): BodyPart {
    const bodyPart = rollBodyPartByWeight(
      Core.PLAYER_DAMAGE_BODY_PART_WEIGHTS,
      random,
    )
    if (!bodyPart) {
      throw new Error('Core damage body-part weights must be greater than zero.')
    }
    return bodyPart
  }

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
        Core.BLAST_RADIUS,
      ),
    ]
  }

  get state(): string {
    return 'full'
  }

  get isPassable(): boolean {
    return true
  }

  get blocksShots(): boolean {
    return false
  }
}
