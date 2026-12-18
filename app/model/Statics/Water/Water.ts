import StaticObject from '../StaticObject/StaticObject'
import type { Point } from '../../../shared/types'

// Clockwise from north. Each mask describes an unrotated sprite.
const N = 1, NE = 2, E = 4, SE = 8, S = 16, SW = 32, W = 64, NW = 128
const cross = N | E | S | W
const edge = E | S | W
const masks = {
  solo: 0, ledge: S, straight: E | W,
  cornerBorder: S | W, corner: S | W | SW,
  edgeBorderLR: edge, edgeBorderR: edge | SW, edgeBorderL: edge | SE,
  edge: edge | SW | SE,
  cross, tripleBorder: cross | NE, diagonalBorder: cross | NW | SE,
  doubleBorder: cross | NW | NE, border: cross | NW | NE | SW, overall: 255,
}

const variants = new Map<number, { name: string; turns: number }>()
for (const [name, mask] of Object.entries(masks)) {
  let rotated = mask
  for (let turns = 0; turns < 4; turns++) {
    if (!variants.has(rotated)) variants.set(rotated, { name, turns })
    rotated = ((rotated << 2) | (rotated >> 6)) & 255
  }
}

export default class Water extends StaticObject {
  readonly type = 'water'
  get state() { return 'solo' }
  get isPassable() { return false }
  get blocksShots() { return false }

  static tile({ x, y }: Point, wet: Set<string>) {
    const has = (dx: number, dy: number) => wet.has(`${x + dx},${y + dy}`)
    let mask = (has(0, -1) ? N : 0) | (has(1, 0) ? E : 0) |
      (has(0, 1) ? S : 0) | (has(-1, 0) ? W : 0)
    // A diagonal fills a corner only when both adjoining sides have water.
    if ((mask & N) && (mask & E) && has(1, -1)) mask |= NE
    if ((mask & E) && (mask & S) && has(1, 1)) mask |= SE
    if ((mask & S) && (mask & W) && has(-1, 1)) mask |= SW
    if ((mask & W) && (mask & N) && has(-1, -1)) mask |= NW
    return variants.get(mask)!
  }
}
