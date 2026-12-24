import type { CellObject, FieldCell, FieldConfig } from '../../../../model/Field/types'
import mockItems from '../../../items/[name]/mockItems'
import mockStatics from '../../../statics/[name]/mockStatics'
import { instruments } from './instruments'

const catalog = Object.keys(mockStatics).filter(name => name !== 'doubloonGenerator')
const pvpCatalog = catalog.filter(name => name !== 'ratsNest')
const columns = 30
const rows = 20
export const randomFieldCapacity = columns * rows - pvpCatalog.length

export default function randomField(id: string, seed: number, botCount: number, playerStarts = 4): FieldConfig {
  // Replay the same layout for the preview and the game.
  function pick(count: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * count)
  }

  const pool = Array.from({ length: columns * rows }, (_, index) => index)
  const cells: FieldCell[] = []
  function place(object: CellObject) {
    const index = pick(pool.length)
    const cell = pool[index]
    pool[index] = pool[pool.length - 1]
    pool.pop()
    cells.push({ x: cell % columns, y: Math.floor(cell / columns), objects: [object] })
  }

  for (let i = 0; i < playerStarts; i++) place({ kind: 'playerSpawn', name: 'sailor' })
  // Reserve one slot per definition before drawing any duplicates.
  // PvP places nests and treasure separately, using the host's settings.
  const names = playerStarts === 0 ? pvpCatalog : catalog
  const capacity = pool.length - botCount
  if (names.length > capacity) throw new Error('Not enough cells for all statics and bots.')
  const placements = [...names]
  const total = names.length + pick(capacity - names.length + 1)
  while (placements.length < total) placements.push(names[pick(names.length)])

  const items = Object.keys(mockItems)
  const armor = items.filter(name => mockItems[name].type === 'armor')
  const chests: string[][] = []
  for (const name of placements) {
    const { type } = mockStatics[name]
    if (name === instruments.name) {
      place(instruments)
    } else if (type === 'chest') {
      const contents: string[] = []
      if (name === 'chArmor' && armor.length) contents.push(...armor)
      else chests.push(contents)
      place({ kind: 'static', name, chest: { mode: 'fixed', canInspect: true, items: contents } })
    } else if (type === 'fire') {
      place({ kind: 'static', name, fireLevel: ([1, 2, 3] as const)[pick(3)] })
    } else if (type === 'core') {
      place({ kind: 'static', name, fuseRounds: 1 + pick(3) })
    } else {
      place({ kind: 'static', name })
    }
  }

  // Deal the whole catalog once before filling any remaining loot slots.
  const remaining = [...items]
  for (let i = 0; remaining.length; i++) {
    const [item] = remaining.splice(pick(remaining.length), 1)
    chests[i % chests.length].push(item)
  }
  for (const contents of chests) {
    const count = 1 + pick(4)
    while (contents.length < count) contents.push(items[pick(items.length)])
  }
  return {
    id, grid: { columns, rows }, cells,
    background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
    gridOffset: { x: 600, y: 400 },
  }
}
