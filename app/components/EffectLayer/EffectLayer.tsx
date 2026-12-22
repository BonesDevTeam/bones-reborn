'use client'

import { useEffect, useRef } from 'react'
import type { BodyPart } from '../../model/Characters/Player/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import type { EffectLayerProps } from './types'
import './EffectLayer.css'

const BODY_PART_ICONS: Record<BodyPart, string> = {
  head: '/assets/UI/Icons/Params/head.png',
  body: '/assets/UI/Icons/Params/body.png',
  arms: '/assets/UI/Icons/Params/arms.png',
  legs: '/assets/UI/Icons/Params/legs.png',
}
const HIT_ICON_SIZE = 28
const HIT_BADGE_SIZE = 36
const HIT_ICON_EXTRA_DURATION = 250
const HIT_ICON_FADE_DURATION = 220

const images = new Map<string, Promise<HTMLImageElement>>()
function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = images.get(src)
  if (cached) return cached
  const loading = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => {
      images.delete(src)
      reject(new Error(`Failed to load image: ${src}`))
    }
    image.src = src
  })
  images.set(src, loading)
  return loading
}

export default function EffectLayer({
  config,
  view,
  effect,
  isRotated = false,
}: EffectLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef(view)
  const isRotatedRef = useRef(isRotated)
  viewRef.current = view
  isRotatedRef.current = isRotated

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

    const { from, to, reactionCenters, bullet, reaction, hitBodyPart } = effect
    const paths = effect.volleyPaths ?? [effect.flightPath ?? [from, to]]
    const flights = paths.map((flightPath) => {
      const flightDistances = flightPath.slice(1).map((point, index) =>
        Math.hypot(point.x - flightPath[index].x, point.y - flightPath[index].y),
      )
      return {
        flightPath, flightDistances,
        length: flightDistances.reduce((sum, segment) => sum + segment, 0),
        bounce: effect.volleyPaths ? flightPath.length > 2 : effect.bounce,
      }
    })
    const distance = Math.max(...flights.map((flight) => flight.length))
    const bulletTime = bullet
      ? Math.max(distance * bullet.timePerCell, 1)
      : 0
    const reactionTime = reaction.frames * reaction.timeForFrame
    const hitBodyPartImage = hitBodyPart
      ? loadImage(BODY_PART_ICONS[hitBodyPart])
      : Promise.resolve(null)
    const reactionPoints = reactionCenters ?? [to]
    const events = effect.events ?? []
    const eventImages = new Map<string, HTMLImageElement>()
    const impactHits = effect.impactHits ?? []
    const imageSources = new Set(events.flatMap((event) => [
      ...(event.reaction ? [event.reaction.image] : []),
      ...(event.hitBodyPart ? [BODY_PART_ICONS[event.hitBodyPart]] : []),
    ]))
    for (const { part } of impactHits) imageSources.add(BODY_PART_ICONS[part])
    const pendingImages = [...imageSources].map(async (src) => eventImages.set(src, await loadImage(src)))
    let nextEvent = 0
    const applyThrough = (elapsed: number) => {
      while (nextEvent < events.length && events[nextEvent].at <= elapsed) {
        events[nextEvent++].apply?.()
      }
    }

    const run = (
      bulletImage: HTMLImageElement | null,
      reactionImage: HTMLImageElement,
      hitIconImage: HTMLImageElement | null,
    ) => {
      let lastFrame = performance.now()
      let elapsed = 0
      const hitIconDuration = reactionTime + HIT_ICON_EXTRA_DURATION
      const badges = events.flatMap((event) => event.hitBodyPart ? [{
        at: event.at,
        position: event.position,
        image: eventImages.get(BODY_PART_ICONS[event.hitBodyPart])!,
      }] : [])
      if (hitIconImage) badges.push({ at: bulletTime, position: to, image: hitIconImage })
      for (const { position, part } of impactHits) {
        badges.push({ at: bulletTime, position, image: eventImages.get(BODY_PART_ICONS[part])! })
      }
      const endTime = Math.max(
        bulletTime + reactionTime,
        ...badges.map(({ at }) => at + hitIconDuration),
        ...events.map(({ at, reaction }) => at + (reaction ? reaction.frames * reaction.timeForFrame : 0)),
      )
      let hasImpacted = false

      const tick = (now: number) => {
        if (isCancelled) return

        elapsed += Math.max(0, now - lastFrame) * (effect.playbackRate?.() ?? 1)
        lastFrame = now
        const geometry = prepare()
        const center = (point: { x: number; y: number }) => ({
          x: geometry.gridX + (point.x + 0.5) * geometry.cellSize,
          y: geometry.gridY + (point.y + 0.5) * geometry.cellSize,
        })
        const reactionFinishes = reactionPoints.map(center)
        applyThrough(elapsed)
        for (const event of events) {
          const animation = event.reaction
          if (!animation || elapsed < event.at) continue
          const frame = Math.floor((elapsed - event.at) / animation.timeForFrame)
          if (frame >= animation.frames) continue
          const image = eventImages.get(animation.image)!
          const width = image.naturalWidth / animation.frames
          const size = geometry.cellSize * (1 + 2 * animation.splashRange)
          const point = center(event.position)
          context.save()
          context.translate(point.x, point.y)
          if (isRotatedRef.current) context.rotate(-Math.PI / 2)
          context.drawImage(image, frame * width, 0, width, image.naturalHeight,
            -size / 2, -size / 2, size, size)
          context.restore()
        }

        if (bullet && bulletImage && elapsed < bulletTime) {
          const progress = elapsed / bulletTime
          const width = geometry.cellSize * bullet.size
          const frameWidth = Math.floor(
            bulletImage.naturalWidth / (bullet.animation?.frames ?? 1),
          )
          const height = (width * bulletImage.naturalHeight) / frameWidth
          const frame = bullet.animation
            ? Math.floor(elapsed / bullet.animation.timeForFrame) %
              bullet.animation.frames
            : 0
          const drawBullet = (x: number, y: number, dx: number, dy: number) => {
            context.save()
            context.translate(x, y)
            context.rotate(Math.atan2(dy, dx))
            context.drawImage(
              bulletImage,
              frame * frameWidth,
              0,
              frameWidth,
              bulletImage.naturalHeight,
              -width / 2,
              -height / 2,
              width,
              height,
            )
            context.restore()
          }
          for (const { flightPath, flightDistances, length, bounce } of flights) {
            // Stagger departures so each core keeps its speed and the volley lands together.
            let distanceAlongPath = length - (1 - progress) * distance
            if (distanceAlongPath < 0) continue
            let segmentIndex = 0
            while (
              segmentIndex < flightDistances.length - 1 &&
              distanceAlongPath > flightDistances[segmentIndex]
            ) {
              distanceAlongPath -= flightDistances[segmentIndex]
              segmentIndex += 1
            }
            const segmentLength = flightDistances[segmentIndex] ?? 0
            const segmentStart = center(flightPath[segmentIndex] ?? from)
            const segmentEnd = center(flightPath[segmentIndex + 1] ?? to)
            const segmentProgress =
              segmentLength > 0 ? distanceAlongPath / segmentLength : 1
            const arc = (effect.arcHeight ?? 0) * geometry.cellSize
            const bounceHeight = arc
              ? 4 * arc * segmentProgress * (1 - segmentProgress)
              : bounce && segmentIndex === flightDistances.length - 1
                ? Math.sin(segmentProgress * Math.PI) * geometry.cellSize * 0.3
                : 0
            const bulletX =
              segmentStart.x +
              (segmentEnd.x - segmentStart.x) * segmentProgress -
              (isRotatedRef.current ? bounceHeight : 0)
            const bulletY =
              segmentStart.y +
              (segmentEnd.y - segmentStart.y) * segmentProgress -
              (isRotatedRef.current ? 0 : bounceHeight)
            const slope = 4 * arc * (1 - 2 * segmentProgress)
            drawBullet(bulletX, bulletY,
              segmentEnd.x - segmentStart.x - (isRotatedRef.current ? slope : 0),
              segmentEnd.y - segmentStart.y - (isRotatedRef.current ? 0 : slope))
          }
          for (const target of effect.extraBulletTargets ?? []) {
            const start = center(from)
            const end = center(target)
            const dx = end.x - start.x
            const dy = end.y - start.y
            drawBullet(start.x + dx * progress, start.y + dy * progress, dx, dy)
          }
        } else {
          if (!hasImpacted) {
            hasImpacted = true
            effect.onImpact()
          }

          const impactElapsed = elapsed - bulletTime
          if (impactElapsed < reactionTime) {
            const frame = Math.min(
              Math.floor(impactElapsed / reaction.timeForFrame),
              reaction.frames - 1,
            )
            const frameWidth = reactionImage.naturalWidth / reaction.frames
            const size = geometry.cellSize * (1 + 2 * reaction.splashRange)
            reactionFinishes.forEach((reactionFinish) => {
              context.save()
              context.translate(reactionFinish.x, reactionFinish.y)
              if (isRotatedRef.current) context.rotate(-Math.PI / 2)
              if (reaction.offsetY) context.translate(0, reaction.offsetY * geometry.cellSize)
              context.drawImage(
                reactionImage,
                frame * frameWidth,
                0,
                frameWidth,
                reactionImage.naturalHeight,
                -size / 2,
                -size / 2,
                size,
                size,
              )
              context.restore()
            })
          }

        }

        for (const badge of badges) {
            const impactElapsed = elapsed - badge.at
            if (impactElapsed < 0 || impactElapsed >= hitIconDuration) continue
            const finish = center(badge.position)
            const appear = Math.max(0, Math.min(impactElapsed / 80, 1))
            const fade = Math.min(
              (hitIconDuration - impactElapsed) / HIT_ICON_FADE_DURATION,
              1,
            )
            const badgeSize = HIT_BADGE_SIZE * appear
            const iconSize = HIT_ICON_SIZE * appear
            const camera = viewRef.current
            const screenX = finish.x * camera.scale + camera.x
            const screenY = finish.y * camera.scale + camera.y
            const badgeX =
              screenX + HIT_BADGE_SIZE * (isRotatedRef.current ? -0.3 : 0.3)
            const badgeY = screenY - HIT_BADGE_SIZE * 0.3
            const pixelRatio = window.devicePixelRatio || 1

            context.save()
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
            context.translate(badgeX, badgeY)
            if (isRotatedRef.current) context.rotate(-Math.PI / 2)
            context.globalAlpha = Math.max(0, Math.min(appear, fade)) * 0.8
            context.fillStyle = 'rgb(24 20 20 / 75%)'
            context.strokeStyle = '#fff'
            context.lineWidth = 2
            context.beginPath()
            context.arc(0, 0, badgeSize / 2, 0, Math.PI * 2)
            context.fill()
            context.stroke()
            context.drawImage(
              badge.image,
              -iconSize / 2,
              -iconSize / 2,
              iconSize,
              iconSize,
            )
            context.restore()
        }

        if (elapsed >= endTime) {
          clear()
          effect.onDone()
          return
        }
        frameId = requestAnimationFrame(tick)
      }

      frameId = requestAnimationFrame(tick)
    }

    Promise.all([
      bullet ? loadImage(bullet.image) : Promise.resolve(null),
      loadImage(reaction.image),
      hitBodyPartImage,
      Promise.all(pendingImages),
    ])
      .then(([bulletImage, reactionImage, hitIconImage]) => {
        if (!isCancelled) run(bulletImage, reactionImage, hitIconImage)
      })
      .catch(() => {
        // Without sprites the shot still lands, just without animation.
        if (isCancelled) return
        applyThrough(Infinity)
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
      aria-label="Ефекти атаки"
    />
  )
}
