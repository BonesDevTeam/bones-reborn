import type { ItemTargetingContext, ShotTarget, WeaponStats } from './types'

const CARDINAL_DIRECTIONS = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
]

export default function getTargetsInRange(
  { origin, fieldSize, players, statics }: ItemTargetingContext,
  stats: WeaponStats,
  radius: number = stats.radius,
  includeStaticTargets = true,
): ShotTarget[] {
  const { minDamage, maxDamage, playerDamage } = stats
  const targets: ShotTarget[] = []

  for (const direction of CARDINAL_DIRECTIONS) {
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

      // Large flames shield everything in their cell and stop the shot.
      if (statics.some((object) =>
        object.isFire && object.blocksShots &&
        object.position.x === position.x && object.position.y === position.y,
      )) break

      const playerTarget = players.find(
        (player) =>
          !player.isCurrentPlayer &&
          player.lives > 0 &&
          !player.isRespawning &&
          player.position.x === position.x &&
          player.position.y === position.y,
      )
      if (playerTarget) {
        if (playerTarget.isOpponent !== false) {
          targets.push({
            position,
            kind: 'player',
            minDamage: playerDamage,
            maxDamage: playerDamage,
          })
        }
        break
      }

      if (!includeStaticTargets) continue

      const target = statics.find(
        (object) =>
          object.position.x === position.x &&
          object.position.y === position.y &&
          object.blocksShots,
      )
      if (target) {
        targets.push({ position, kind: 'static', minDamage, maxDamage })
        break
      }
    }
  }

  return targets
}
