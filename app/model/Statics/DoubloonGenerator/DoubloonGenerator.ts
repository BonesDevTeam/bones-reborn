import StaticObject from '../StaticObject/StaticObject'

export default class DoubloonGenerator extends StaticObject {
  readonly type = 'doubloonGenerator'
  get isPassable() { return false }
  get blocksShots() { return false }
  get state() { return 'full' }
}
