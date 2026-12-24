'use client'

import { useEffect, useRef, useState } from 'react'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { SpriteLayerProps } from './types'
import Water from '../../model/Statics/Water/Water'
import './SpriteLayer.css'

export default function SpriteLayer({
  config,
  sprites,
  view,
  isRotated = false,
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
  const isRotatedRef = useRef(isRotated)
  const [error, setError] = useState('')
  viewRef.current = view
  const wet = new Set(sprites.filter(s => s.water).map(({ position }) => `${position.x},${position.y}`))
  const frozen = new Set(sprites.filter(s => s.ice).map(({ position }) => `${position.x},${position.y}`))
  spritesRef.current = sprites.map(sprite => {
    const tiles = sprite.ice ?? sprite.water
    if (!tiles) return sprite
    const { name, turns } = Water.tile(sprite.position, sprite.ice ? frozen : wet)
    return { ...sprite, src: tiles[name], turns }
  }).sort((first, second) => {
    // A gliding player spans two cells while its logical position is still the origin.
    if (!!first.glide !== !!second.glide) return first.glide ? 1 : -1
    if (first.position.x === second.position.x && first.position.y === second.position.y) {
      if (first.placementMarker || second.placementMarker) {
        return Number(Boolean(first.placementMarker)) - Number(Boolean(second.placementMarker))
      }
      return Number(Boolean(first.fire)) - Number(Boolean(second.fire))
    }
    return isRotated
      ? first.position.x - second.position.x ||
        second.position.y - first.position.y
      : first.position.y - second.position.y ||
        first.position.x - second.position.x
  })
  isRotatedRef.current = isRotated

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) {
      setError('Не вдалося створити шар.')
      return undefined
    }

    const images = new Map<string, HTMLImageElement>()
    const highlightedImages = new Map<
      string,
      { canvas: HTMLCanvasElement; padding: number }
    >()
    let highlightedImageScale = 0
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

    const getHighlightedImage = (
      image: HTMLImageElement,
      spriteSize: number,
      renderScale: number,
      kind: 'hostile' | 'activeBot' | 'opponent' | 'activeOpponent' | 'interactable',
      shouldCache = true,
    ) => {
      if (highlightedImageScale !== renderScale) {
        highlightedImages.clear()
        highlightedImageScale = renderScale
      }

      const key = `${kind}:${image.src}:${spriteSize}`
      if (shouldCache) {
        const cached = highlightedImages.get(key)
        if (cached) return cached
      }

      const pixelSize = spriteSize * renderScale
      const outlineSize = Math.max(1, spriteSize * 0.035) * renderScale
      const padding = Math.ceil(outlineSize * 6)
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(pixelSize) + padding * 2
      canvas.height = Math.ceil(pixelSize) + padding * 2
      const imageContext = canvas.getContext('2d')
      if (!imageContext) {
        setError('Не вдалося створити підсвітку спрайта.')
        return null
      }

      if (kind !== 'interactable') {
        for (let ring = 1; ring <= 5; ring += 1) {
          imageContext.globalAlpha = 0.55 / ring
          for (let step = 0; step < 16; step += 1) {
            const angle = (step * Math.PI) / 8
            imageContext.drawImage(
              image,
              padding + Math.cos(angle) * outlineSize * ring * 0.45,
              padding + Math.sin(angle) * outlineSize * ring * 0.45,
              pixelSize,
              pixelSize,
            )
          }
        }
        imageContext.globalAlpha = 1
        imageContext.globalCompositeOperation = 'source-in'
        imageContext.fillStyle = {
          hostile: '#ff3030',
          activeBot: '#ff9200',
          opponent: '#bd65ff',
          activeOpponent: '#36edff',
        }[kind]
        imageContext.fillRect(0, 0, canvas.width, canvas.height)
        imageContext.globalCompositeOperation = 'source-over'
      } else {
        for (let step = 0; step < 16; step += 1) {
          const angle = (step * Math.PI) / 8
          imageContext.drawImage(
            image,
            padding + Math.cos(angle) * outlineSize,
            padding + Math.sin(angle) * outlineSize,
            pixelSize,
            pixelSize,
          )
        }
        imageContext.globalCompositeOperation = 'source-in'
        imageContext.fillStyle = '#50ef6b'
        imageContext.fillRect(0, 0, canvas.width, canvas.height)
        imageContext.globalCompositeOperation = 'source-over'
      }
      imageContext.drawImage(image, padding, padding, pixelSize, pixelSize)
      const result = { canvas, padding: padding / renderScale }
      if (shouldCache) highlightedImages.set(key, result)
      return result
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
      let hasAnimatedSprite = false
      const time = performance.now()
      spritesRef.current.forEach((sprite) => {
        let { position } = sprite
        let spriteScale = 1
        const teleport = sprite.teleport
        if (sprite.glide && !teleport) {
          const { from, to, startedAt, duration } = sprite.glide
          // Constant speed across tile boundaries, without easing at every cell.
          const progress = Math.max(0, Math.min(1, (time - startedAt) / duration))
          position = {
            x: from.x + (to.x - from.x) * progress,
            y: from.y + (to.y - from.y) * progress,
          }
          if (progress < 1) hasAnimatedSprite = true
        }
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
          const spriteSize = geometry.cellSize * (sprite.size ?? 1) * spriteScale
          const spriteX = cellX + (geometry.cellSize - spriteSize) / 2
          const spriteY = cellY + (geometry.cellSize - spriteSize) / 2
          const outlinePadding = sprite.hostile || sprite.interactable
            ? Math.max(1, spriteSize * 0.035) * 6
            : 0
          const left = (spriteX - outlinePadding) * camera.scale + camera.x
          const top = (spriteY - outlinePadding) * camera.scale + camera.y
          const right =
            (spriteX + spriteSize + outlinePadding) * camera.scale + camera.x
          const bottom =
            (spriteY + spriteSize + outlinePadding) * camera.scale + camera.y
          if (right < 0 || bottom < 0 || left > width || top > height) return

          const image = getImage(sprite.src)
          if (image.complete && image.naturalWidth && spriteSize > 0) {
            context.save()
            const turns = sprite.turns ?? (isRotatedRef.current ? -1 : 0)
            if (turns) {
              const centerX = cellX + geometry.cellSize / 2
              const centerY = cellY + geometry.cellSize / 2
              context.translate(centerX, centerY)
              context.rotate(turns * Math.PI / 2)
              context.translate(-centerX, -centerY)
            }
            const highlight = sprite.opponent
              ? sprite.activeTurn ? 'activeOpponent' : 'opponent'
              : sprite.hostile
                ? sprite.activeTurn ? 'activeBot' : 'hostile'
              : sprite.interactable
                ? 'interactable'
                : null
            if (sprite.fire || sprite.powerStation) {
              hasAnimatedSprite = true
              const phase = time + position.x * 137 + position.y * 79
              if (sprite.fire === 1) {
                const height = spriteSize * (0.95 + 0.05 * Math.sin(phase / 85))
                context.drawImage(image, spriteX, spriteY + spriteSize - height, spriteSize, height)
              } else {
                const step = Math.floor(phase / 75) % 18
                const frame = sprite.powerStation
                  ? Math.floor(phase / 115) % 10
                  : step <= 9 ? step : 18 - step
                const width = image.naturalWidth / 10
                context.drawImage(image, frame * width, 0, width, image.naturalHeight,
                  spriteX, spriteY, spriteSize, spriteSize)
              }
            } else if (highlight) {
              const renderScale = pixelRatio * camera.scale
              const cached = getHighlightedImage(
                image,
                spriteSize,
                renderScale,
                highlight,
                !teleport,
              )
              if (cached) {
                context.drawImage(
                  cached.canvas,
                  spriteX - cached.padding,
                  spriteY - cached.padding,
                  cached.canvas.width / renderScale,
                  cached.canvas.height / renderScale,
                )
              } else {
                context.drawImage(image, spriteX, spriteY, spriteSize, spriteSize)
              }
            } else {
              context.drawImage(image, spriteX, spriteY, spriteSize, spriteSize)
            }
            context.restore()
          }
        }
      })

      const cannon = spritesRef.current.find(sprite => sprite.controlZone)
      if (cannon?.controlZone) {
        const { gridX, gridY, cellSize } = geometry
        const { minRange, maxRange } = cannon.controlZone
        context.save()
        context.beginPath()
        context.rect(gridX, gridY, config.grid.columns * cellSize, config.grid.rows * cellSize)
        context.clip()
        context.beginPath()
        // Chebyshev distance gives a square ring with a blind spot in the middle.
        for (const radius of [maxRange, minRange - 1]) {
          if (radius < 0) continue
          const side = (radius * 2 + 1) * cellSize
          context.rect(gridX + (cannon.position.x - radius) * cellSize,
            gridY + (cannon.position.y - radius) * cellSize, side, side)
        }
        context.fillStyle = 'rgb(255 40 40 / 20%)'
        context.fill('evenodd')
        context.strokeStyle = '#ff5656'
        context.lineWidth = Math.max(1, cellSize * 0.06)
        context.stroke()
        context.restore()
      }

      spritesRef.current.forEach(({ position, target, placementMarker }) => {
        const x = geometry.gridX + position.x * geometry.cellSize
        const y = geometry.gridY + position.y * geometry.cellSize
        if (target && !placementMarker) drawTarget(context, x, y, geometry.cellSize)
      })

      // Draw labels last so neighbouring sprites never cover them.
      spritesRef.current.forEach(({ position, target }) => {
        if (typeof target?.label !== 'string') return
        const x = geometry.gridX + position.x * geometry.cellSize
        const y = geometry.gridY + position.y * geometry.cellSize
        drawTargetLabel(context, x, y, geometry.cellSize, target.label)
      })

      if ((hasActiveTeleport || hasAnimatedSprite) && animationFrameRef.current === null) {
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
      ctx.translate(x + size / 2, y + size / 2)
      if (isRotatedRef.current) ctx.rotate(-Math.PI / 2)
      ctx.strokeText(label, 0, -size * 0.55)
      ctx.fillStyle = '#fff'
      ctx.fillText(label, 0, -size * 0.55)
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
  }, [view, sprites, isRotated])

  return (
    <>
      <canvas ref={canvasRef} className={className} role="img" aria-label={label} />
      {error && <p className="game-error" role="alert">{error}</p>}
    </>
  )
}
