import Item from '../Item/Item'
import type { ItemTargetingContext, ShotTarget } from '../Item/types'
import type { Point } from '../../../shared/types'

const SHOT_DIRECTIONS: Point[] = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
]

export default abstract class RangedWeapon extends Item {
  getTargets({
    origin,
    fieldSize,
    players,
    statics,
  }: ItemTargetingContext): ShotTarget[] {
    const { radius, minDamage, maxDamage, playerDamage } = this.stats
    const targets: ShotTarget[] = []

    for (const direction of SHOT_DIRECTIONS) {
      for (let distance = 1; distance <= radius; distance += 1) {
        const position = {
          x: origin.x + direction.x * distance,
          y: origin.y + direction.y * distance,
        }
        const isInside =
          position.x >= 0 &&
          position.y >= 0 &&
          position.x < fieldSize.columns &&
          position.y < fieldSize.rows
        if (!isInside) break

        const playerTarget = players.find(
          (player) =>
            !player.isCurrentPlayer &&
            player.lives > 0 &&
            !player.isRespawning &&
            player.position.x === position.x &&
            player.position.y === position.y,
        )
        if (playerTarget) {
          targets.push({
            position,
            kind: 'player',
            minDamage: playerDamage,
            maxDamage: playerDamage,
          })
          break
        }

        const target = statics.find(
          (object) =>
            object.position.x === position.x &&
            object.position.y === position.y,
        )
        if (target && !target.isPassable) {
          targets.push({ position, kind: 'static', minDamage, maxDamage })
          break
        }
      }
    }

    return targets
  }
}
