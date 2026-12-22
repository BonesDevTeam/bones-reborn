import type { CellObject, FieldConfig } from './types'
import { instruments } from '../../api/fields/[id]/maps/instruments'
import { outerChest } from '../../api/fields/[id]/maps/loot'

export const columns = 30
export const rows = 20
export const blankMap = '.'.repeat(columns * rows)

// Stable one-byte tile codes keep a complete board within the WebSocket message limit.
type Tile = Extract<CellObject, { kind: 'static' }>
export const tiles: Record<string, Tile> = {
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

export function validMap(layout: unknown, required: number): layout is string {
  if (typeof layout !== 'string' || layout.length !== blankMap.length) return false
  let free = 0
  for (const code of layout) {
    if (code === '.') free++
    else if (!Object.prototype.hasOwnProperty.call(tiles, code)) return false
  }
  return free >= required
}

export const deck: FieldConfig = {
  id: 'custom', grid: { columns, rows },
  background: { src: '/assets/Environments/Images/Ship.png', width: 3000, height: 2000 },
  gridOffset: { x: 600, y: 400 }, cells: [],
}

export function customField(layout: string): FieldConfig {
  return { ...deck, cells: layout.split('').flatMap((code, index) => code === '.' ? [] : [{
    x: index % columns, y: Math.floor(index / columns), objects: [tiles[code]],
  }]) }
}
