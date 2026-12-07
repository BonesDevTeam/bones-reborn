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
  const animationFrameRef = useRef<number | null>(null)
  const risingAnimationRef = useRef<number | null>(null)
  const completedAnimationRef = useRef<number | null>(null)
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

      let hasActiveTeleport = false
      spritesRef.current.forEach((sprite) => {
        let { position } = sprite
        let spriteScale = 1
        const teleport = sprite.teleport
        if (teleport) {
          const elapsed = performance.now() - teleport.startedAt
          const totalDuration = teleport.phaseDuration * 2
          if (elapsed < teleport.phaseDuration) {
            position = teleport.from
            spriteScale = 1 - elapsed / teleport.phaseDuration
            hasActiveTeleport = true
          } else if (elapsed < totalDuration) {
            position = teleport.to
            spriteScale = (elapsed - teleport.phaseDuration) / teleport.phaseDuration
            hasActiveTeleport = true
            if (risingAnimationRef.current !== teleport.id) {
              risingAnimationRef.current = teleport.id
              teleport.onRise()
            }
          } else {
            position = teleport.to
            if (completedAnimationRef.current !== teleport.id) {
              completedAnimationRef.current = teleport.id
              teleport.onComplete()
            }
          }
        }

        const cellX = geometry.gridX + position.x * geometry.cellSize
        const cellY = geometry.gridY + position.y * geometry.cellSize

        if (sprite.highlighted && spriteScale > 0) {
          context.lineWidth = Math.max(1.5, geometry.cellSize * 0.06)
          context.strokeStyle = '#ffd24a'
          context.strokeRect(cellX, cellY, geometry.cellSize, geometry.cellSize)
        }

        if (sprite.placementMarker) {
          context.save()
          context.fillStyle = 'rgb(255 205 50 / 28%)'
          context.fillRect(cellX, cellY, geometry.cellSize, geometry.cellSize)
          context.lineWidth = Math.max(1.5, geometry.cellSize * 0.06)
          context.strokeStyle = '#ffcd32'
          context.strokeRect(cellX, cellY, geometry.cellSize, geometry.cellSize)
          context.restore()
        }

        if (sprite.src) {
          const image = getImage(sprite.src)
          if (image.complete && image.naturalWidth) {
            const spriteSize = geometry.cellSize * (sprite.size ?? 1) * spriteScale
            const spriteX = cellX + (geometry.cellSize - spriteSize) / 2
            const spriteY = cellY + (geometry.cellSize - spriteSize) / 2
            if (sprite.hostile) {
              context.save()
              const outlineSize = Math.max(1, spriteSize * 0.035)
              context.filter = `drop-shadow(0 0 ${outlineSize}px #ff3030) drop-shadow(0 0 ${outlineSize}px #ff3030)`
              context.drawImage(image, spriteX, spriteY, spriteSize, spriteSize)
              context.restore()
            } else {
              context.drawImage(image, spriteX, spriteY, spriteSize, spriteSize)
            }
          }
        }
      })

      spritesRef.current.forEach(({ position, target }) => {
        const x = geometry.gridX + position.x * geometry.cellSize
        const y = geometry.gridY + position.y * geometry.cellSize
        if (target) drawTarget(context, x, y, geometry.cellSize)
      })

      // Draw labels last so neighbouring sprites never cover them.
      spritesRef.current.forEach(({ position, target }) => {
        if (typeof target?.label !== 'string') return
        const x = geometry.gridX + position.x * geometry.cellSize
        const y = geometry.gridY + position.y * geometry.cellSize
        drawTargetLabel(context, x, y, geometry.cellSize, target.label)
      })

      if (hasActiveTeleport && animationFrameRef.current === null) {
        animationFrameRef.current = window.requestAnimationFrame(() => {
          animationFrameRef.current = null
          renderRef.current()
        })
      }
    }

    function drawTarget(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
    ) {
      ctx.save()
      ctx.fillStyle = 'rgb(255 40 40 / 35%)'
      ctx.fillRect(x, y, size, size)
      ctx.shadowColor = '#ff2b2b'
      ctx.shadowBlur = size * 0.4
      ctx.lineWidth = Math.max(1.5, size * 0.06)
      ctx.strokeStyle = '#ff5a5a'
      ctx.strokeRect(x, y, size, size)
      ctx.restore()
    }

    function drawTargetLabel(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      label: string,
    ) {
      ctx.save()
      ctx.font = `700 ${size * 0.32}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      ctx.lineWidth = size * 0.08
      ctx.strokeStyle = 'rgb(0 0 0 / 70%)'
      ctx.strokeText(label, x + size / 2, y - size * 0.05)
      ctx.fillStyle = '#fff'
      ctx.fillText(label, x + size / 2, y - size * 0.05)
      ctx.restore()
    }

    renderRef.current = render
    const observer = new ResizeObserver(render)
    observer.observe(canvas)
    render()

    return () => {
      isDisposed = true
      observer.disconnect()
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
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
