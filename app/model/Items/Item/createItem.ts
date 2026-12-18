import Cleaver from '../Cleaver/Cleaver'
import Chicken from '../Chicken/Chicken'
import Medkit from '../Medkit/Medkit'
import MineInstaller from '../MineInstaller/MineInstaller'
import Matches from '../Matches/Matches'
import Hammer from '../Hammer/Hammer'
import FloorMop from '../FloorMop/FloorMop'
import RocketLauncher from '../RocketLauncher/RocketLauncher'
import RazeGun from '../RazeGun/RazeGun'
import FireGun from '../FireGun/FireGun'
import Pistol from '../Pistol/Pistol'
import Rifle from '../Rifle/Rifle'
import RumBottle from '../RumBottle/RumBottle'
import Armor from '../Armor/Armor'
import CoreThrower from '../CoreThrower/CoreThrower'
import MapTeleport from '../MapTeleport/MapTeleport'
import OilTanker from '../OilTanker/OilTanker'
import type Item from './Item'
import type { ItemData } from './types'

export function createItemFromJSON(data: ItemData): Item {
  switch (data.type) {
    case 'armor':
      return new Armor(data)
    case 'chicken':
      return new Chicken(data)
    case 'coreThrower':
      return new CoreThrower(data)
    case 'map':
      return new MapTeleport(data)
    case 'medkit':
      return new Medkit(data)
    case 'mineInstaller':
      return new MineInstaller(data)
    case 'matches':
      return new Matches(data)
    case 'hammer':
      return new Hammer(data)
    case 'floorMop':
      return new FloorMop(data)
    case 'rocketLauncher':
      return new RocketLauncher(data)
    case 'razeGun':
      return new RazeGun(data)
    case 'fireGun':
      return new FireGun(data)
    case 'oilTanker':
      return new OilTanker(data)
    case 'cleaver':
      return new Cleaver(data)
    case 'pistol':
      return new Pistol(data)
    case 'rifle':
      return new Rifle(data)
    case 'rumBottle':
      return new RumBottle(data)
    default: {
      const unknownItem: never = data
      throw new Error(`Unknown item type: ${String(unknownItem)}`)
    }
  }
}
