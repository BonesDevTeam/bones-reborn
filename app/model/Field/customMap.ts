import type { CellObject, FieldConfig } from './types'
import statics from '../../api/statics/[name]/mockStatics'
import { instruments } from '../../api/fields/[id]/maps/instruments'
import { outerChest, centralChest, flagshipOuterChest, flagshipCentralChest } from '../../api/fields/[id]/maps/loot'

// The ship and its playable area both have a 3:2 aspect ratio.
export const grids = Array.from({ length: 17 }, (_, i) => ({
  columns: (i + 4) * 3, rows: (i + 4) * 2,
}))

function centeredIndex(x: number, y: number, from: FieldConfig['grid'], to: FieldConfig['grid']) {
  const cx = x + Math.floor(to.columns / 2) - Math.floor(from.columns / 2)
  const cy = y + Math.floor(to.rows / 2) - Math.floor(from.rows / 2)
  return cx < 0 || cy < 0 || cx >= to.columns || cy >= to.rows ? -1 : cy * to.columns + cx
}

export function resizeMap(layout: string, grid: FieldConfig['grid']) {
  const from = deckFor(layout).grid
  const cells = Array<string>(grid.columns * grid.rows).fill('.')
  let cropped = 0
  for (let i = 0; i < layout.length; i++) {
    if (layout[i] === '.') continue
    const index = centeredIndex(i % from.columns, Math.floor(i / from.columns), from, grid)
    if (index < 0) cropped++
    else cells[index] = layout[i]
  }
  return { layout: cells.join(''), cropped }
}

// A layout uses one UTF-16 code unit per cell. Preserve published map codes.
type Tile = Extract<CellObject, { kind: 'static' }>
export function placedChests(layout = '') {
  return layout.split('D').length - 1
}

export function placedNests(layout = '') {
  return layout.split('n').length - 1
}

const presets: Record<string, Tile> = {
  D: { kind: 'static', name: 'doubloonGenerator' },
  b: { kind: 'static', name: 'box' },
  B: { kind: 'static', name: 'boxes' },
  r: { kind: 'static', name: 'barrel' },
  d: { kind: 'static', name: 'boards' },
  s: { kind: 'static', name: 'stairs' },
  c: outerChest as Tile,
  a: { kind: 'static', name: 'chArmor', chest: { mode: 'fixed', canInspect: true,
    items: ['LegsArmorT1', 'BodyArmorT1', 'ArmsArmorT1', 'HeadArmorT1'] } },
  t: instruments as Tile,
  p: { kind: 'static', name: 'powerStation' },
  n: { kind: 'static', name: 'ratsNest' },
  S: { kind: 'static', name: 'sniperCannon' },
  R: { kind: 'static', name: 'rocketCannon' },
  O: { kind: 'static', name: 'oilCannon' },
  m: { kind: 'static', name: 'mine' },
  k: { kind: 'static', name: 'core', fuseRounds: 2 },
  o: { kind: 'static', name: 'oil' },
  '1': { kind: 'static', name: 'fire', fireLevel: 1 },
  '2': { kind: 'static', name: 'fire', fireLevel: 2 },
  '3': { kind: 'static', name: 'fire', fireLevel: 3 },
  h: { kind: 'static', name: 'waterHole' },
  w: { kind: 'static', name: 'water' },
  i: { kind: 'static', name: 'ice' },
}

// Preserve preset chest sizes and fuse lengths without duplicating palette buttons.
export const variants: Record<string, Tile> = {
  C: outerChest as Tile,
  '5': flagshipOuterChest as Tile,
  '6': centralChest as Tile,
  '7': flagshipCentralChest as Tile,
  K: { ...presets.k, fuseRounds: 1 },
  L: { ...presets.k, fuseRounds: 3 },
}
// New names get a private-use character independent of catalog ordering.
// Never silently reassign a published map code when the catalog changes.
function automaticCode(name: string) {
  let value = 0
  for (let i = 0; i < name.length; i++) value = (value * 131 + name.charCodeAt(i)) % 6400
  return String.fromCharCode(0xe000 + value)
}

function buildPalette() {
  const palette: Record<string, Tile> = {}
  const configured = new Set<string>()
  for (const [code, tile] of Object.entries(presets)) {
    if (!Object.hasOwn(statics, tile.name)) continue
    palette[code] = tile
    configured.add(tile.name)
  }
  for (const [name, definition] of Object.entries(statics)) {
    if (configured.has(name)) continue
    const code = automaticCode(name)
    if (palette[code] || variants[code]) {
      throw new Error(`Map code collision for ${name}. Assign an explicit code in customMap.ts presets.`)
    }
    const tile: Tile = { kind: 'static', name }
    if (definition.type === 'chest') tile.chest = (outerChest as Tile).chest
    if (definition.type === 'core') tile.fuseRounds = 2
    if (definition.type === 'fire') tile.fireLevel = 1
    palette[code] = tile
  }
  return palette
}

export const tiles = buildPalette()
const definitions = { ...tiles, ...variants }
const codes = new Map(Object.entries(tiles).map(([code, tile]) => [tile.name, code]))

export function fieldLayout(field: FieldConfig) {
  const { columns, rows } = field.grid
  const cells = Array<string>(columns * rows).fill('.')
  for (const cell of field.cells) {
    for (const object of cell.objects) {
      if (object.kind !== 'static') continue
      let code = codes.get(object.name)
      if (object.name === 'chest' && object.chest?.mode === 'fixed') code = 'C'
      if (object.name === 'fire') code = String(object.fireLevel ?? 1)
      if (object.name === 'core') code = object.fuseRounds === 1 ? 'K' : object.fuseRounds === 3 ? 'L' : 'k'
      if (object.name === 'chest' && object.chest?.mode === 'random' && object.chest.itemCount > 4) {
        code = String(object.chest.itemCount)
      }
      if (!code || !definitions[code]) throw new Error('Невідомий об’єкт карти')
      cells[cell.y * columns + cell.x] = code
    }
  }
  return cells.join('')
}

export function validMap(layout: unknown, required: number): layout is string {
  if (typeof layout !== 'string' || !grids.some(g => layout.length === g.columns * g.rows)) return false
  let free = 0
  for (const code of layout) {
    if (code === '.') free++
    else if (!Object.prototype.hasOwnProperty.call(definitions, code)) return false
  }
  return free >= required
}

const decks: FieldConfig[] = grids.map(grid => ({
  id: 'custom', grid,
  background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
  gridOffset: { x: 600, y: 400 }, cells: [],
}))

export function deckFor(layout: string) {
  const deck = decks.find(({ grid }) => grid.columns * grid.rows === layout.length)
  if (!deck) throw new Error('Непідтримуваний розмір карти')
  return deck
}

export function customField(layout: string, randomSource?: FieldConfig): FieldConfig {
  const deck = deckFor(layout)
  const { columns } = deck.grid
  const loot = new Map<number, Tile>()
  if (randomSource) for (const cell of randomSource.cells) {
    const index = centeredIndex(cell.x, cell.y, randomSource.grid, deck.grid)
    if (index < 0) continue
    for (const object of cell.objects) {
      if (object.kind === 'static' && object.name === 'chest') loot.set(index, object)
    }
  }
  return { ...deck, cells: layout.split('').flatMap((code, index) => code === '.' ? [] : [{
    x: index % columns, y: Math.floor(index / columns),
    objects: [code === 'C' ? loot.get(index) ?? definitions.C : definitions[code]],
  }]) }
}
