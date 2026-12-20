'use client'

import { useEffect, useRef, useState } from 'react'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { GameCanvasProps } from './types'
import './GameCanvas.css'

function drawGrid(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  cellSize: number,
  columns: number,
  rows: number,
) {
  const cellWidth = cellSize
  const cellHeight = cellSize

  context.lineWidth = Math.max(0.65, Math.min(1.3, cellWidth * 0.035))
  context.strokeStyle = 'rgba(38, 23, 16, 0.66)'

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const cellX = x + column * cellWidth
      const cellY = y + row * cellHeight

      context.fillStyle = (row + column) % 2 === 0
        ? 'rgba(104, 62, 38, 0.2)'
        : 'rgba(65, 39, 27, 0.13)'
      context.fillRect(cellX, cellY, cellWidth, cellHeight)
      context.strokeRect(cellX, cellY, cellWidth, cellHeight)
    }
  }
}

export default function GameCanvas({ config, view }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const renderRef = useRef<() => void>(() => {})
  const viewRef = useRef(view)
  const [error, setError] = useState('')
  viewRef.current = view

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      setError('Не вдалося створити ігрове полотно.')
      return undefined
    }

    const background = new Image()
    let isDisposed = false

    const { grid, background: backgroundConfig } = config
    const deck = document.createElement('canvas')
    let cachedWidth = 0
    let cachedHeight = 0
    let cachedRatio = 0

    const render = () => {
      if (isDisposed) return

      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (!width || !height) return

      const pixelRatio = window.devicePixelRatio || 1
      const backingWidth = Math.round(width * pixelRatio)
      const backingHeight = Math.round(height * pixelRatio)
      if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
        canvas.width = backingWidth
        canvas.height = backingHeight
      }

      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)

      if (!background.complete || !background.naturalWidth) return

      const geometry = getFieldGeometry(config, width, height)
      const camera = viewRef.current
      // Cache only the ship rectangle. Panning and zooming reuse the same bitmap.
      if (cachedWidth !== width || cachedHeight !== height || cachedRatio !== pixelRatio) {
        const resolution = Math.min(pixelRatio * 2, backgroundConfig.width / geometry.imageWidth)
        deck.width = Math.ceil(geometry.imageWidth * resolution)
        deck.height = Math.ceil(geometry.imageHeight * resolution)
        const layer = deck.getContext('2d')
        if (layer) {
          layer.scale(deck.width / geometry.imageWidth, deck.height / geometry.imageHeight)
          layer.drawImage(background, 0, 0, geometry.imageWidth, geometry.imageHeight)
          drawGrid(layer, geometry.gridX - geometry.imageX, geometry.gridY - geometry.imageY,
            geometry.cellSize, grid.columns, grid.rows)
          cachedWidth = width
          cachedHeight = height
          cachedRatio = pixelRatio
        }
      }
      context.setTransform(
        pixelRatio * camera.scale,
        0,
        0,
        pixelRatio * camera.scale,
        pixelRatio * camera.x,
        pixelRatio * camera.y,
      )
      const useCache = cachedWidth === width && cachedHeight === height && cachedRatio === pixelRatio
      context.drawImage(
        useCache ? deck : background,
        geometry.imageX,
        geometry.imageY,
        geometry.imageWidth,
        geometry.imageHeight,
      )
      if (!useCache) drawGrid(
        context,
        geometry.gridX,
        geometry.gridY,
        geometry.cellSize,
        grid.columns,
        grid.rows,
      )
    }

    renderRef.current = render
    const handleError = () => {
      if (!isDisposed) setError('Не вдалося завантажити фон корабля.')
    }

    background.addEventListener('load', render)
    background.addEventListener('error', handleError)
    background.src = backgroundConfig.src

    const observer = new ResizeObserver(render)
    observer.observe(canvas)
    render()

    return () => {
      isDisposed = true
      deck.width = deck.height = 0
      observer.disconnect()
      background.removeEventListener('load', render)
      background.removeEventListener('error', handleError)
      renderRef.current = () => {}
    }
  }, [config])

  useEffect(() => {
    renderRef.current()
  }, [view])

  return (
    <>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        role="img"
        aria-label={`Карта корабля з ігровою сіткою ${config.grid.columns} на ${config.grid.rows}`}
      />
      {error && <p className="game-error" role="alert">{error}</p>}
    </>
  )
}
