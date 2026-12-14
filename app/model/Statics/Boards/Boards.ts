import StaticObject from '../StaticObject/StaticObject'

export default class Boards extends StaticObject {
  readonly type = 'boards'
  get state() { return 'full' }
  get isPassable() { return true }
  get blocksShots() { return false }
}
