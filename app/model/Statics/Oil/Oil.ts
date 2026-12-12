import StaticObject from '../StaticObject/StaticObject'

export default class Oil extends StaticObject {
  static readonly DRYING_TURNS = 5
  readonly type = 'oil'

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
