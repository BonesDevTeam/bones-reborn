import Pistol from '../Pistol/Pistol'
import type Item from './Item'
import type { ItemData } from './types'

export function createItemFromJSON(data: ItemData): Item {
  switch (data.type) {
    case 'pistol':
      return new Pistol(data)
    default:
      throw new Error(`Unknown item type: ${String(data.type)}`)
  }
}
