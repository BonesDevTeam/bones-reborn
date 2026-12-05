'use client'

import { useEffect, useRef, useState } from 'react'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { SpriteLayerProps } from './types'
import './SpriteLayer.css'

export default function SpriteLayer({
  config,
  sprites,
  view,
  className,
  label,
}: SpriteLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const renderRef = useRef<() => void>(() => {})
  const viewRef = useRef(view)
  const spritesRef = useRef(sprites)
  const [error, setError] = useState('')
  viewRef.current = view
  spritesRef.current = sprites

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      setError('Не вдалося створити шар.')
      return undefined
    }

    const images = new Map<string, HTMLImageElement>()
    let isDisposed = false

    const getImage = (src: string) => {
      let image = images.get(src)
      if (!image) {
        image = new Image()
        image.addEventListener('load', render)
        image.addEventListener('error', () => {
          if (!isDisposed) setError(`Не вдалося завантажити зображення: ${src}.`)
        })
        image.src = src
        images.set(src, image)
      }
      return image
    }

    function render() {
      if (isDisposed || !canvas || !context) return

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

      const geometry = getFieldGeometry(config, width, height)
      const camera = viewRef.current
      context.setTransform(
        pixelRatio * camera.scale,
        0,
        0,
        pixelRatio * camera.scale,
        pixelRatio * camera.x,
        pixelRatio * camera.y,
      )

      spritesRef.current.forEach(({ src, position, highlighted }) => {
        const cellX = geometry.gridX + position.x * geometry.cellSize
        const cellY = geometry.gridY + position.y * geometry.cellSize

        if (highlighted) {
          context.lineWidth = Math.max(1.5, geometry.cellSize * 0.06)
          context.strokeStyle = '#ffd24a'
          context.strokeRect(cellX, cellY, geometry.cellSize, geometry.cellSize)
        }

        const image = getImage(src)
        if (!image.complete || !image.naturalWidth) return
        context.drawImage(image, cellX, cellY, geometry.cellSize, geometry.cellSize)
      })
    }

    renderRef.current = render
    const observer = new ResizeObserver(render)
    observer.observe(canvas)
    render()

    return () => {
      isDisposed = true
      observer.disconnect()
      renderRef.current = () => {}
    }
  }, [config])

  useEffect(() => {
    renderRef.current()
  }, [view, sprites])

  return (
    <>
      <canvas ref={canvasRef} className={className} role="img" aria-label={label} />
      {error && <p className="game-error" role="alert">{error}</p>}
    </>
  )
}
