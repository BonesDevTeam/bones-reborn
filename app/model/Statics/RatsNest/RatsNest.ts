import StaticObject from '../StaticObject/StaticObject'
import type { GameState } from '../../../store/gameSlice/types'
import type { Point } from '../../../shared/types'
import getNeighboringCells from '../../../lib/grid/getNeighboringCells'
import { MAX_BODY_PART_HP } from '../../Characters/Player/Player'

export const cellKey = ({ x, y }: Point) => `${x},${y}`
export const ratSprite = (loaded: boolean) =>
  `/assets/Characters/Images/rat/${loaded ? 'full' : 'empty'}.png`

export default class RatsNest extends StaticObject {
  readonly type = 'ratsNest'
  static readonly capacity = 5

  get state() { return this.currentHp ? 'empty' : 'zero' }
  get isPassable() { return !this.currentHp }
  get blocksShots() { return !this.isPassable }

  static population(game: GameState, position: Point) {
    const key = cellKey(position)
    return game.players.filter(p => p.rat?.nest === key && p.data.lives > 0).length
  }

  static isReady(game: GameState, position: Point, round = game.turnNumber) {
    return round % 2 === 0 && this.population(game, position) < this.capacity
  }

  static spawn(game: GameState) {
    if (game.stolenChests == null || !game.fieldSize) return
    // The round counter has already advanced at this point.
    const round = game.turnNumber - 1
    const occupied = new Set(game.statics.map(s => cellKey(s.position)))
    for (const p of game.players) {
      if (p.data.lives > 0 && !p.isRespawning) occupied.add(cellKey(p.position))
      if (p.controller !== 'ai') occupied.add(cellKey(p.spawnPosition))
    }
    for (const { position, data } of game.statics) {
      if (data.type !== 'ratsNest' || !data.currentHp ||
        !this.isReady(game, position, round)) continue
      const spawn = getNeighboringCells(position, game.fieldSize, [], false, 8)
        .find(point => !occupied.has(cellKey(point)))
      if (!spawn) continue
      occupied.add(cellKey(spawn))
      game.players.push({
        controller: 'ai',
        rat: { nest: cellKey(position) },
        position: spawn,
        spawnPosition: { ...spawn },
        data: {
          name: 'rat', displayName: 'Щур', image: ratSprite(false),
          inventory: [], maxMovePoints: 4, currentMovePoints: 4,
          lives: 1, bodyPartHp: { ...MAX_BODY_PART_HP, body: 1 },
        },
      })
    }
  }
}
