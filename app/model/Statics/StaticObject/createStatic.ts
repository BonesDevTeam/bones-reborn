import Box from '../Box/Box'
import Cannon from '../Cannon/Cannon'
import Water from '../Water/Water'
import Ice from '../Ice/Ice'
import WaterHole from '../Water/WaterHole'
import RatsNest from '../RatsNest/RatsNest'
import Boards from '../Boards/Boards'
import Barrel from '../Barrel/Barrel'
import Boxes from '../Boxes/Boxes'
import Mine from '../Mine/Mine'
import Stairs from '../Stairs/Stairs'
import Chest from '../Chest/Chest'
import DoubloonGenerator from '../DoubloonGenerator/DoubloonGenerator'
import Core from '../Core/Core'
import Oil from '../Oil/Oil'
import Fire from '../Fire/Fire'
import PowerStation from '../PowerStation/PowerStation'
import randomElement from '../../../lib/randomElement/randomElement'
import type StaticObject from './StaticObject'
import type { ChestConfig, StaticApiData, StaticData } from './types'

export function createStaticFromJSON(data: StaticData): StaticObject {
  switch (data.type) {
    case 'cannon':
      return new Cannon(data)
    case 'water':
      return new Water(data)
    case 'ice':
      return new Ice(data)
    case 'waterHole':
      return new WaterHole(data)
    case 'ratsNest':
      return new RatsNest(data)
    case 'box':
      return new Box(data)
    case 'boards':
      return new Boards(data)
    case 'barrel':
      return new Barrel(data)
    case 'boxes':
      return new Boxes(data)
    case 'mine':
      return new Mine(data)
    case 'stairs':
      return new Stairs(data)
    case 'doubloonGenerator':
      return new DoubloonGenerator(data)
    case 'chest':
      return new Chest(data)
    case 'core':
      return new Core(data)
    case 'oil':
      return new Oil(data)
    case 'fire':
      return new Fire(data)
    case 'powerStation':
      return new PowerStation(data)
    default:
      throw new Error(`Невідомий тип статичного об'єкта: ${String(data.type)}`)
  }
}

export function createStaticFromApi(
  data: StaticApiData,
  chest?: ChestConfig,
): StaticObject {
  if (data.type !== 'chest' && chest) {
    throw new Error(`Static object "${data.name}" cannot have chest contents.`)
  }
  if (
    data.type === 'chest' &&
    (!chest ||
      (chest.mode === 'random' &&
        (!Number.isInteger(chest.itemCount) ||
          chest.itemCount < 0 ||
          (chest.itemCount > 0 && !chest.possibleItems.length))) ||
      (chest.mode === 'fixed' && !chest.items.length))
  ) {
    throw new Error(`Invalid contents for chest "${data.name}".`)
  }

  return createStaticFromJSON({
    ...(data.cannon ? { cannon: { ...data.cannon, ammo: data.cannon.magazine, cooldown: 0 } } : {}),
    name: data.name,
    displayName: data.displayName,
    type: data.type,
    description: data.description,
    images: data.images,
    size: data.size,
    movementPenalty: data.stats.movementPenalty,
    ...(data.type === 'oil' ? { fuseTurnsRemaining: Oil.DRYING_TURNS } : {}),
    ...(data.stats.hp === undefined ? {} : { maxHp: data.stats.hp }),
    ...(chest && data.type === 'chest'
      ? {
          chest: {
            ...chest,
            remainingItems:
              chest.mode === 'fixed'
                ? [...chest.items]
                : Array.from({ length: chest.itemCount }, () => {
                    const name = randomElement(chest.possibleItems)
                    if (!name) throw new Error(`Chest "${data.name}" has no possible items.`)
                    return name
                  }),
          },
        }
      : {}),
  })
}
