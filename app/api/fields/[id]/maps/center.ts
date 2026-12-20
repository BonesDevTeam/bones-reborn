import type { FieldCell, FieldConfig } from '../../../../model/Field/types'
import { possibleItems } from './loot'

const chest = {
  kind: 'static' as const,
  name: 'chest',
  chest: {
    mode: 'random' as const,
    itemCount: 3,
    possibleItems,
    canInspect: true,
  },
}

const armorChest = {
  kind: 'static' as const,
  name: 'chArmor',
  chest: {
    mode: 'fixed' as const,
    items: ['LegsArmorT1', 'BodyArmorT1', 'ArmsArmorT1', 'HeadArmorT1'],
    canInspect: true,
  },
}

const createStaticCells = (
  name: string,
  positions: [number, number][],
): FieldCell[] =>
  positions.map(([x, y]) => ({
    x,
    y,
    objects: [{ kind: 'static' as const, name }],
  }))

const cells: FieldCell[] = [
  { x: 10, y: 6, objects: [{ kind: 'static', name: 'sniperCannon' }] },
  { x: 19, y: 13, objects: [{ kind: 'static', name: 'sniperCannon' }] },
  { x: 19, y: 6, objects: [{ kind: 'static', name: 'sniperCannon' }] },
  { x: 10, y: 13, objects: [{ kind: 'static', name: 'sniperCannon' }] },
  { x: 13, y: 5, objects: [{ kind: 'static', name: 'rocketCannon' }] },
  { x: 16, y: 14, objects: [{ kind: 'static', name: 'rocketCannon' }] },
  { x: 16, y: 5, objects: [{ kind: 'static', name: 'rocketCannon' }] },
  { x: 13, y: 14, objects: [{ kind: 'static', name: 'rocketCannon' }] },
  { x: 23, y: 5, objects: [{ kind: 'static', name: 'powerStation' }] },
  { x: 6, y: 14, objects: [{ kind: 'static', name: 'powerStation' }] },
  { x: 6, y: 5, objects: [{ kind: 'static', name: 'powerStation' }] },
  { x: 23, y: 14, objects: [{ kind: 'static', name: 'powerStation' }] },
  { x: 1, y: 1, objects: [{ kind: 'playerSpawn', name: 'sailor' }] },
  { x: 28, y: 1, objects: [{ kind: 'playerSpawn', name: 'cook' }] },
  { x: 1, y: 18, objects: [{ kind: 'playerSpawn', name: 'sailor' }] },
  { x: 28, y: 18, objects: [{ kind: 'playerSpawn', name: 'cook' }] },
  ...createStaticCells('box', [
    [4, 0], [25, 0], [4, 1], [8, 1], [20, 1], [25, 1], [4, 2], [8, 2],
    [20, 2], [25, 2], [13, 3], [14, 3], [15, 3], [0, 4], [2, 4],
    [7, 4], [8, 4], [9, 4], [10, 4], [18, 4], [19, 4], [20, 4], [21, 4],
    [22, 4], [27, 4], [29, 4], [8, 7], [20, 7], [21, 7], [0, 8],
    [3, 8], [6, 8], [23, 8], [26, 8], [29, 8], [3, 9], [6, 9], [13, 9],
    [15, 9], [23, 9], [26, 9], [0, 10], [3, 10], [6, 10], [23, 10],
    [26, 10], [29, 10], [8, 11], [20, 11], [21, 11], [0, 15],
    [2, 15], [7, 15], [8, 15], [9, 15], [10, 15], [18, 15], [19, 15],
    [20, 15], [21, 15], [22, 15], [27, 15], [29, 15], [13, 16],
    [14, 16], [15, 16], [4, 17], [8, 17], [20, 17], [25, 17], [4, 18],
    [8, 18], [20, 18], [25, 18], [4, 19], [25, 19],
  ]),
  ...createStaticCells('boxes', [
    [12, 0], [16, 0], [10, 1], [18, 1], [10, 2], [18, 2], [5, 4], [24, 4],
    [4, 5], [5, 5], [24, 5], [25, 5], [0, 6], [29, 6], [3, 7], [12, 7],
    [16, 7], [26, 7], [11, 8], [12, 8], [16, 8], [17, 8], [11, 10], [12, 10],
    [16, 10], [17, 10], [3, 11], [12, 11], [16, 11], [26, 11], [0, 12],
    [29, 12], [4, 14], [5, 14], [24, 14], [25, 14], [5, 15], [24, 15],
    [10, 17], [18, 17], [10, 18], [18, 18], [12, 19], [16, 19],
  ]),
  ...createStaticCells('barrel', [
    [7, 0], [10, 0], [18, 0], [22, 0], [12, 1], [16, 1], [3, 2], [5, 2],
    [24, 2], [26, 2], [2, 3], [5, 3], [12, 3], [16, 3], [24, 3], [27, 3],
    [2, 5], [3, 5], [14, 5], [26, 5], [27, 5], [14, 6], [4, 7], [6, 7],
    [14, 7], [23, 7], [25, 7], [4, 11], [6, 11], [14, 11], [23, 11],
    [25, 11], [14, 12], [14, 13], [2, 14], [3, 14], [26, 14], [27, 14],
    [2, 16], [5, 16], [12, 16], [16, 16], [24, 16], [27, 16], [3, 17],
    [5, 17], [24, 17], [26, 17], [12, 18], [16, 18], [7, 19], [10, 19],
    [18, 19], [22, 19],
  ]),
  ...createStaticCells('stairs', [
    [0, 0], [29, 0], [2, 9], [14, 9], [27, 9], [0, 19], [29, 19],
  ]),
  { x: 3, y: 0, objects: [armorChest] },
  { x: 26, y: 0, objects: [armorChest] },
  { x: 3, y: 19, objects: [armorChest] },
  { x: 26, y: 19, objects: [armorChest] },
  { x: 5, y: 0, objects: [chest] },
  { x: 24, y: 0, objects: [chest] },
  { x: 14, y: 1, objects: [chest] },
  { x: 4, y: 9, objects: [chest] },
  { x: 25, y: 9, objects: [chest] },
  { x: 14, y: 18, objects: [chest] },
  { x: 5, y: 19, objects: [chest] },
  { x: 24, y: 19, objects: [chest] },
]

const center: FieldConfig = {
  id: 'center',
  grid: { columns: 30, rows: 20 },
  background: {
    src: '/assets/Environments/Images/Ship.png',
    width: 3000,
    height: 2000,
  },
  gridOffset: { x: 600, y: 400 },
  cells,
}

export default center
