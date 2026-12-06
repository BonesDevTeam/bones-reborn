import StaticObject from '../StaticObject/StaticObject'

export default class Stairs extends StaticObject {
  readonly type = 'stairs'

  get state(): string {
    return 'default'
  }

  get isPassable(): boolean {
    return true
  }
}
