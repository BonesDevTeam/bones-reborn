import type { FieldConfig } from '../../model/Field/types'
import type { FieldGeometry } from './types'

export default function getFieldGeometry(
  config: FieldConfig,
  viewportWidth: number,
  viewportHeight: number,
): FieldGeometry {
  const { background, grid, gridOffset } = config
  const scale = Math.min(
    viewportWidth / background.width,
    viewportHeight / background.height,
  )
  const imageWidth = background.width * scale
  const imageHeight = background.height * scale
  const imageX = (viewportWidth - imageWidth) / 2
  const imageY = (viewportHeight - imageHeight) / 2
  const cellSize = Math.min(
    (background.width - gridOffset.x * 2) / grid.columns,
    (background.height - gridOffset.y * 2) / grid.rows,
  ) * scale

  return {
    imageX,
    imageY,
    imageWidth,
    imageHeight,
    gridX: imageX + gridOffset.x * scale,
    gridY: imageY + gridOffset.y * scale,
    cellSize,
  }
}
