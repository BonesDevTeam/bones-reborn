export interface BulletConfig {
  name: string
  image: string
  // Milliseconds the bullet needs to cross one cell.
  timePerCell: number
  // Image width in cells.
  size: number
  animation?: { frames: number; timeForFrame: number }
}

export interface ReactionConfig {
  offsetY?: number
  name: string
  // Horizontal sprite sheet with `frames` equal frames.
  image: string
  frames: number
  timeForFrame: number
  // How far the reaction spreads beyond the cell, in cells.
  splashRange: number
}
