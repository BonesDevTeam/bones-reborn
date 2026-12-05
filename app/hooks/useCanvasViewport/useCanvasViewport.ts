'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Point, View } from '../../shared/types'
import type { CanvasViewport, Gesture } from './types'

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const CENTER_DURATION_MS = 400
const INITIAL_VIEW: View = { scale: 1, x: 0, y: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function getDistance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

function getCenter(first: Point, second: Point): Point {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  }
}

export default function useCanvasViewport(): CanvasViewport {
  const stageRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<View>(INITIAL_VIEW)
  const pointersRef = useRef(new Map<number, Point>())
  const gestureRef = useRef<Gesture>({ mode: 'idle' })
  const animationRef = useRef<number | null>(null)
  const [view, setView] = useState<View>(INITIAL_VIEW)
  const [isDragging, setIsDragging] = useState(false)

  const updateView = useCallback((nextView: View) => {
    const stage = stageRef.current
    if (!stage) return

    const { width, height } = stage.getBoundingClientRect()
    const minX = width * (1 - nextView.scale)
    const minY = height * (1 - nextView.scale)
    const boundedView: View = {
      scale: nextView.scale,
      x: clamp(nextView.x, minX, 0),
      y: clamp(nextView.y, minY, 0),
    }

    viewRef.current = boundedView
    setView(boundedView)
  }, [])

  const cancelAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }, [])

  const centerOn = useCallback(
    (point: Point) => {
      const stage = stageRef.current
      if (!stage) return

      cancelAnimation()
      const from = viewRef.current
      const { scale } = from
      const to = {
        x: clamp(
          stage.clientWidth / 2 - point.x * scale,
          stage.clientWidth * (1 - scale),
          0,
        ),
        y: clamp(
          stage.clientHeight / 2 - point.y * scale,
          stage.clientHeight * (1 - scale),
          0,
        ),
      }
      const startTime = performance.now()

      const step = (now: number) => {
        const progress = Math.min((now - startTime) / CENTER_DURATION_MS, 1)
        const eased = 1 - (1 - progress) ** 3
        updateView({
          scale,
          x: from.x + (to.x - from.x) * eased,
          y: from.y + (to.y - from.y) * eased,
        })
        animationRef.current =
          progress < 1 ? requestAnimationFrame(step) : null
      }
      animationRef.current = requestAnimationFrame(step)
    },
    [cancelAnimation, updateView],
  )

  useEffect(() => cancelAnimation, [cancelAnimation])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    const observer = new ResizeObserver(() => updateView(viewRef.current))
    observer.observe(stage)

    return () => observer.disconnect()
  }, [updateView])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    function handleWheel(event: WheelEvent) {
      event.preventDefault()
      cancelAnimation()

      const currentView = viewRef.current
      const rect = stage!.getBoundingClientRect()
      const point = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }
      const scale = clamp(
        currentView.scale * Math.exp(-event.deltaY * 0.001),
        MIN_ZOOM,
        MAX_ZOOM,
      )
      const worldX = (point.x - currentView.x) / currentView.scale
      const worldY = (point.y - currentView.y) / currentView.scale

      updateView({
        scale,
        x: point.x - worldX * scale,
        y: point.y - worldY * scale,
      })
    }

    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  }, [updateView, cancelAnimation])

  function getStagePoint(event: ReactPointerEvent<HTMLDivElement>): Point {
    const rect = stageRef.current!.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  function startPan(point: Point) {
    gestureRef.current = {
      mode: 'pan',
      startPoint: point,
      startView: viewRef.current,
    }
    setIsDragging(true)
  }

  function startPinch(points: Point[]) {
    const [first, second] = points
    gestureRef.current = {
      mode: 'pinch',
      startView: viewRef.current,
      startDistance: Math.max(getDistance(first, second), 1),
      startCenter: getCenter(first, second),
    }
    setIsDragging(true)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return

    cancelAnimation()
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = getStagePoint(event)
    pointersRef.current.set(event.pointerId, point)

    if (pointersRef.current.size >= 2) {
      startPinch([...pointersRef.current.values()].slice(0, 2))
    } else {
      startPan(point)
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(event.pointerId)) return

    event.preventDefault()
    const point = getStagePoint(event)
    pointersRef.current.set(event.pointerId, point)

    const gesture = gestureRef.current
    if (gesture.mode === 'pinch' && pointersRef.current.size >= 2) {
      const [first, second] = [...pointersRef.current.values()].slice(0, 2)
      const center = getCenter(first, second)
      const scale = clamp(
        gesture.startView.scale *
          getDistance(first, second) /
          gesture.startDistance,
        MIN_ZOOM,
        MAX_ZOOM,
      )
      const worldX =
        (gesture.startCenter.x - gesture.startView.x) /
        gesture.startView.scale
      const worldY =
        (gesture.startCenter.y - gesture.startView.y) /
        gesture.startView.scale

      updateView({
        scale,
        x: center.x - worldX * scale,
        y: center.y - worldY * scale,
      })
      return
    }

    if (gesture.mode === 'pan' && pointersRef.current.size === 1) {
      updateView({
        ...gesture.startView,
        x: gesture.startView.x + point.x - gesture.startPoint.x,
        y: gesture.startView.y + point.y - gesture.startPoint.y,
      })
    }
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(event.pointerId)
    const remaining = [...pointersRef.current.values()]

    if (remaining.length >= 2) {
      startPinch(remaining.slice(0, 2))
    } else if (remaining.length === 1) {
      startPan(remaining[0])
    } else {
      gestureRef.current = { mode: 'idle' }
      setIsDragging(false)
    }
  }

  return {
    stageRef,
    view,
    isDragging,
    centerOn,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
    },
  }
}
