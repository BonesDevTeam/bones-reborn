import Cleaver from '../Cleaver/Cleaver'
import Pistol from '../Pistol/Pistol'
import Rifle from '../Rifle/Rifle'
import type Item from './Item'
import type { ItemData } from './types'

export function createItemFromJSON(data: ItemData): Item {
  switch (data.type) {
    case 'cleaver':
      return new Cleaver(data)
    case 'pistol':
      return new Pistol(data)
    case 'rifle':
      return new Rifle(data)
    default:
      throw new Error(`Unknown item type: ${String(data.type)}`)
  }
}
