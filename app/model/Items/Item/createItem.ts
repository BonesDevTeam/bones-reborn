import Cleaver from '../Cleaver/Cleaver'
import Medkit from '../Medkit/Medkit'
import Pistol from '../Pistol/Pistol'
import Rifle from '../Rifle/Rifle'
import type Item from './Item'
import type { ItemData, HealingItemData, WeaponItemData } from './types'

function isWeaponItemData(data: ItemData): data is WeaponItemData {
  const { stats } = data
  return (
    data.type !== 'medkit' &&
    data.reactions !== undefined &&
    typeof stats.radius === 'number' &&
    typeof stats.minDamage === 'number' &&
    typeof stats.maxDamage === 'number' &&
    typeof stats.playerDamage === 'number' &&
    stats.bodyPartWeights !== undefined
  )
}

function isHealingItemData(data: ItemData): data is HealingItemData {
  return (
    data.type === 'medkit' &&
    typeof data.stats.healValue === 'number' &&
    typeof data.stats.chargesPerGame === 'number'
  )
}

export function createItemFromJSON(data: ItemData): Item {
  if (data.type === 'medkit') {
    if (!isHealingItemData(data)) {
      throw new Error('Invalid item data for medkit.')
    }
    return new Medkit(data)
  }

  if (!isWeaponItemData(data)) {
    throw new Error(`Invalid weapon data for "${data.name}".`)
  }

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
