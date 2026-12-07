import Box from '../Box/Box'
import Barrel from '../Barrel/Barrel'
import Boxes from '../Boxes/Boxes'
import Mine from '../Mine/Mine'
import Stairs from '../Stairs/Stairs'
import type StaticObject from './StaticObject'
import type { StaticApiData, StaticData } from './types'

export function createStaticFromJSON(data: StaticData): StaticObject {
  switch (data.type) {
    case 'box':
      return new Box(data)
    case 'barrel':
      return new Barrel(data)
    case 'boxes':
      return new Boxes(data)
    case 'mine':
      return new Mine(data)
    case 'stairs':
      return new Stairs(data)
    default:
      throw new Error(`Невідомий тип статичного об'єкта: ${String(data.type)}`)
  }
}

export function createStaticFromApi(data: StaticApiData): StaticObject {
  return createStaticFromJSON({
    name: data.name,
    displayName: data.displayName,
    type: data.type,
    description: data.description,
    images: data.images,
    size: data.size,
    movementPenalty: data.stats.movementPenalty,
    ...(data.stats.hp === undefined ? {} : { maxHp: data.stats.hp }),
  })
}
