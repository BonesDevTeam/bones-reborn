import type { FieldConfig } from '../../../../model/Field/types'

const training: FieldConfig = {
  id: 'training',
  grid: { columns: 13, rows: 9 },
  background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
  gridOffset: { x: 655, y: 415 },
  cells: [
    { x: 2, y: 4, objects: [{ kind: 'playerSpawn', name: 'sailor' }] },
    { x: 11, y: 4, objects: [{ kind: 'aiSpawn', name: 'sailor' }] },
    { x: 3, y: 3, objects: [{
      kind: 'static', name: 'chest',
      chest: { mode: 'fixed', items: ['rifle', 'medkit', 'hammer'], canInspect: true },
    }] },
    { x: 4, y: 6, objects: [{ kind: 'static', name: 'box' }] },
    { x: 5, y: 6, objects: [{ kind: 'static', name: 'boxes' }] },
    { x: 6, y: 2, objects: [{ kind: 'static', name: 'barrel' }] },
    { x: 7, y: 2, objects: [{ kind: 'static', name: 'box' }] },
    { x: 8, y: 5, objects: [{ kind: 'static', name: 'boxes' }] },
    { x: 8, y: 6, objects: [{ kind: 'static', name: 'barrel' }] },
    { x: 1, y: 7, objects: [{ kind: 'static', name: 'stairs' }] },
    { x: 10, y: 1, objects: [{ kind: 'static', name: 'stairs' }] },
  ],
}

export default training
