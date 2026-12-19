import type { FieldCell, FieldConfig } from '../../../../model/Field/types'
import { instruments } from './instruments'

const cells: FieldCell[] = []
function place(x: number, y: number, name: string) {
  cells.push({ x, y, objects: [{ kind: 'static', name }] })
}

for (const [x, y] of [[3, 3], [26, 16], [26, 3], [3, 16]]) {
  cells.push({ x, y, objects: [{ kind: 'playerSpawn', name: 'sailor' }] })
  cells.push({ x: x < 15 ? x + 1 : x - 1, y, objects: [instruments] })
  cells.push({ x, y: y < 10 ? y + 1 : y - 1, objects: [{
    kind: 'static', name: 'chest',
    chest: { mode: 'fixed', items: ['floorMop', 'floorMop', 'hammer', 'rifle'], canInspect: true },
  }] })
}

// Two leaks on open deck. The pools eventually merge.
place(7, 6, 'waterHole')
place(7, 13, 'waterHole')
for (const y of [7, 8, 11, 12]) place(7, y, 'water')

// A narrow channel opening into the main hold at both ends.
place(14, 9, 'waterHole')
for (let y = 4; y <= 15; y++) {
  place(13, y, 'boxes')
  place(15, y, 'boxes')
}
for (const y of [7, 8, 10, 11]) place(14, y, 'water')

// A sealed compartment with a weak section on its western side.
place(22, 9, 'waterHole')
for (let x = 20; x <= 24; x++) {
  for (let y = 7; y <= 11; y++) {
    if (x === 20 || x === 24 || y === 7 || y === 11) {
      place(x, y, x === 20 ? 'box' : 'boxes')
    }
  }
}

// Pre-flooded tiles for testing corners, junctions and cleanup on turn one.
for (const [x, y] of [[9, 2], [19, 15], [20, 15], [21, 15], [20, 14], [20, 16],
  [10, 15], [11, 15], [11, 16], [10, 16], [11, 17]]) place(x, y, 'water')

const floodTest: FieldConfig = {
  id: 'floodTest',
  grid: { columns: 30, rows: 20 },
  background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
  gridOffset: { x: 600, y: 400 },
  cells,
}

export default floodTest
