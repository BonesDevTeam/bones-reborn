import type { CellObject, FieldCell, FieldConfig } from '../../../../model/Field/types'
import { possibleItems } from './loot'
import smugglers from './smugglers'
import { bastionCells } from './bastion'
import { ratFlagship } from './flagship'

export default function ratRun(id: string, seed = 0, nests = 0): FieldConfig {
  const layout = id.split('-')[0]
  const field = layout === 'ratFlagship' ? ratFlagship : smugglers
  const { columns, rows } = field.grid
  const cells: FieldCell[] = []
  const occupied = new Set<number>()
  const place = (x: number, y: number, object: CellObject) => {
    occupied.add(y * columns + x)
    cells.push({ x, y, objects: [object] })
  }

  if (layout === 'smugglers' || layout === 'ratBastion' || layout === 'ratFlagship') {
    for (const cell of layout === 'ratBastion' ? bastionCells : field.cells) {
      occupied.add(cell.y * columns + cell.x)
      cells.push(cell)
    }
  } else if (id === 'narrows' || id.startsWith('narrows-')) {
    // Mirror the northwest quarter.
    const quarter = [
      '.....#.......#.',
      '.S.#.#.#####.#.',
      '.###...#...#...',
      '...P.#.#...#R#.',
      '##.###.###...#.',
      '...#.....#.C.#.',
      '##.#.###.#####.',
      '...#...#.O.....',
      '.#####.#.##b##.',
      '.......#...C...',
    ]
    quarter.forEach((row, y) => [...row].forEach((tile, x) => {
      if (tile === '.') return
      const right = columns - 1 - x
      const bottom = rows - 1 - y
      for (const [cx, cy] of [[x, y], [right, bottom], [right, y], [x, bottom]]) {
        if (tile === 'P') place(cx, cy, { kind: 'playerSpawn', name: 'sailor' })
        else if (tile === 'R' || tile === 'O') place(cx, cy, {
          kind: 'static', name: tile === 'R' ? 'rocketCannon' : 'oilCannon',
        })
        else if (tile === 'C') place(cx, cy, {
          kind: 'static', name: 'chest',
          chest: { mode: 'random', itemCount: 5, possibleItems, canInspect: true },
        })
        else place(cx, cy, { kind: 'static', name: tile === 'S' ? 'stairs' : tile === 'b' ? 'barrel' : 'boxes' })
      }
    }))
  } else {
    for (const [x, y] of [[3, 3], [26, 16], [26, 3], [3, 16]]) {
      place(x, y, { kind: 'playerSpawn', name: 'sailor' })
    }
    for (const x of [1, 28]) {
      for (const y of [5, 14]) place(x, y, { kind: 'static', name: 'stairs' })
    }
    for (const x of [11, 18]) {
      for (const y of [6, 13]) {
        place(x, y, {
          kind: 'static', name: 'chest',
          chest: { mode: 'random', itemCount: 5, possibleItems, canInspect: true },
        })
      }
    }
    // Two cargo holds with side entrances and a clear central aisle.
    for (const x of [13, 16]) {
      for (const y of [2, 17]) place(x, y, { kind: 'static', name: 'sniperCannon' })
    }
    for (const x of [9, 20]) {
      for (const y of [7, 12]) place(x, y, { kind: 'static', name: 'rocketCannon' })
    }
    for (const x of [7, 22]) {
      for (const y of [2, 3, 4, 5, 8, 9, 10, 11, 14, 15, 16, 17]) {
        place(x, y, { kind: 'static', name: 'boxes' })
      }
    }
    for (const y of [4, 8, 11, 15]) {
      for (const x of [10, 11, 12, 13, 16, 17, 18, 19]) {
        place(x, y, { kind: 'static', name: 'box' })
      }
      for (const x of [5, 24]) place(x, y, { kind: 'static', name: 'barrel' })
    }
  }

  const pool = Array.from({ length: columns * rows }, (_, i) => i)
    .filter(i => !occupied.has(i))
  for (let i = 0; i < nests; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const [index] = pool.splice(Math.floor(seed / 4294967296 * pool.length), 1)
    place(index % columns, Math.floor(index / columns), { kind: 'static', name: 'ratsNest' })
  }
  return {
    id, grid: { columns, rows }, cells,
    background: field.background,
    gridOffset: field.gridOffset,
  }
}
