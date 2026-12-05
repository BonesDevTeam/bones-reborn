import type { FieldCell, FieldConfig } from '../../../model/Field/types'

const box = { kind: 'static', name: 'box' } as const

const cells: FieldCell[] = [
  { x: 10, y: 1, objects: [{ kind: 'playerSpawn', name: 'sailor' }] },
  { x: 26, y: 10, objects: [{ kind: 'playerSpawn', name: 'cook' }] },
  { x: 8, y: 4, objects: [box] },
  { x: 9, y: 4, objects: [box] },
  { x: 10, y: 4, objects: [box] },
  { x: 15, y: 8, objects: [box] },
  { x: 15, y: 9, objects: [box] },
  { x: 15, y: 10, objects: [box] },
  { x: 20, y: 12, objects: [box] },
  { x: 21, y: 12, objects: [box] },
]

const mockFields: Record<string, FieldConfig> = {
  ship: {
    id: 'ship',
    grid: {
      columns: 30,
      rows: 20,
    },
    background: {
      src: '/assets/Environments/Images/Ship.png',
      width: 3000,
      height: 2000,
    },
    gridOffset: {
      x: 600,
      y: 400,
    },
    cells,
  },
}

export default mockFields
