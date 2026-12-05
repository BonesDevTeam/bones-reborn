'use client'

import { useEffect, useRef } from 'react'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { EffectLayerProps } from './types'
import './EffectLayer.css'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`))
    image.src = src
  })
}

export default function EffectLayer({ config, view, effect }: EffectLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef(view)
  viewRef.current = view

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!effect || !canvas || !context) return undefined

    let isCancelled = false
    let frameId = 0

    const clear = () => {
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
    }

    const prepare = () => {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const pixelRatio = window.devicePixelRatio || 1
      const backingWidth = Math.round(width * pixelRatio)
      const backingHeight = Math.round(height * pixelRatio)
      if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
        canvas.width = backingWidth
        canvas.height = backingHeight
      }

      clear()
      const camera = viewRef.current
      context.setTransform(
        pixelRatio * camera.scale,
        0,
        0,
        pixelRatio * camera.scale,
        pixelRatio * camera.x,
        pixelRatio * camera.y,
      )
      return getFieldGeometry(config, width, height)
    }

    const { from, to, bullet, reaction } = effect
    const distance = Math.hypot(to.x - from.x, to.y - from.y)
    const bulletTime = Math.max(distance * bullet.timePerCell, 1)
    const reactionTime = reaction.frames * reaction.timeForFrame

    const run = (
      bulletImage: HTMLImageElement,
      reactionImage: HTMLImageElement,
    ) => {
      const startTime = performance.now()
      let hasImpacted = false

      const tick = (now: number) => {
        if (isCancelled) return

        const elapsed = now - startTime
        const geometry = prepare()
        const center = (point: { x: number; y: number }) => ({
          x: geometry.gridX + (point.x + 0.5) * geometry.cellSize,
          y: geometry.gridY + (point.y + 0.5) * geometry.cellSize,
        })
        const start = center(from)
        const finish = center(to)

        if (elapsed < bulletTime) {
          const progress = elapsed / bulletTime
          const width = geometry.cellSize * bullet.size
          const height = (width * bulletImage.naturalHeight) / bulletImage.naturalWidth
          context.save()
          context.translate(
            start.x + (finish.x - start.x) * progress,
            start.y + (finish.y - start.y) * progress,
          )
          context.rotate(Math.atan2(finish.y - start.y, finish.x - start.x))
          context.drawImage(bulletImage, -width / 2, -height / 2, width, height)
          context.restore()
        } else {
          if (!hasImpacted) {
            hasImpacted = true
            effect.onImpact()
          }

          const frame = Math.min(
            Math.floor((elapsed - bulletTime) / reaction.timeForFrame),
            reaction.frames - 1,
          )
          const frameWidth = reactionImage.naturalWidth / reaction.frames
          const size = geometry.cellSize * (1 + 2 * reaction.splashRange)
          context.drawImage(
            reactionImage,
            frame * frameWidth,
            0,
            frameWidth,
            reactionImage.naturalHeight,
            finish.x - size / 2,
            finish.y - size / 2,
            size,
            size,
          )
        }

        if (elapsed >= bulletTime + reactionTime) {
          clear()
          effect.onDone()
          return
        }
        frameId = requestAnimationFrame(tick)
      }

      frameId = requestAnimationFrame(tick)
    }

    Promise.all([loadImage(bullet.image), loadImage(reaction.image)])
      .then(([bulletImage, reactionImage]) => {
        if (!isCancelled) run(bulletImage, reactionImage)
      })
      .catch(() => {
        // Without sprites the shot still lands, just without animation.
        if (isCancelled) return
        effect.onImpact()
        effect.onDone()
      })

    return () => {
      isCancelled = true
      cancelAnimationFrame(frameId)
      clear()
    }
  }, [effect, config])

  return (
    <canvas
      ref={canvasRef}
      className="effect-canvas"
      role="img"
      aria-label="Ефекти пострілу"
    />
  )
}
