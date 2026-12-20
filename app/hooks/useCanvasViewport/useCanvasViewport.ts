'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Point, View } from '../../shared/types'
import type { CanvasViewport, Gesture } from './types'

const MIN_ZOOM = 1
const MAX_ZOOM = 6
const CENTER_DURATION_MS = 400
const REVEAL_MARGIN_PX = 40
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

export default function useCanvasViewport(isRotated = false, overview = false): CanvasViewport {
  const stageRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<View>(INITIAL_VIEW)
  const pointersRef = useRef(new Map<number, Point>())
  const gestureRef = useRef<Gesture>({ mode: 'idle' })
  const animationRef = useRef<number | null>(null)
  const inputFrameRef = useRef<number | null>(null)
  const [view, setView] = useState<View>(INITIAL_VIEW)
  const [isDragging, setIsDragging] = useState(false)

  const updateView = useCallback((nextView: View, fromGesture = false) => {
    const stage = stageRef.current
    if (!stage) return

    const { clientWidth: width, clientHeight: height } = stage
    const minX = width * (1 - nextView.scale)
    const minY = height * (1 - nextView.scale)
    const boundedView: View = {
      scale: nextView.scale,
      x: clamp(nextView.x, minX, 0),
      y: clamp(nextView.y, minY, 0),
    }

    const currentView = viewRef.current
    if (
      boundedView.scale === currentView.scale &&
      boundedView.x === currentView.x &&
      boundedView.y === currentView.y
    ) {
      return
    }

    viewRef.current = boundedView
    // Keep gesture math current, but publish only the latest position per frame.
    if (!fromGesture) {
      setView(boundedView)
    } else if (inputFrameRef.current === null) {
      inputFrameRef.current = requestAnimationFrame(() => {
        inputFrameRef.current = null
        setView(viewRef.current)
      })
    }
  }, [])

  const cancelAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }, [])

  const getStagePoint = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const stage = stageRef.current
      if (!stage) return null
      const rect = stage.getBoundingClientRect()
      return isRotated
        ? { x: clientY - rect.top, y: rect.right - clientX }
        : { x: clientX - rect.left, y: clientY - rect.top }
    },
    [isRotated],
  )

  useEffect(() => {
    cancelAnimation()
    pointersRef.current.clear()
    gestureRef.current = { mode: 'idle' }
    setIsDragging(false)
    updateView(viewRef.current)
  }, [isRotated, overview, cancelAnimation, updateView])

  const animateTo = useCallback(
    (to: View) => {
      cancelAnimation()
      const from = viewRef.current
      const startTime = performance.now()

      const step = (now: number) => {
        const progress = Math.min((now - startTime) / CENTER_DURATION_MS, 1)
        const eased = 1 - (1 - progress) ** 3
        updateView({
          scale: from.scale + (to.scale - from.scale) * eased,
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

  const centerOn = useCallback(
    (point: Point) => {
      const stage = stageRef.current
      if (!stage) return

      const { scale } = viewRef.current
      const moveCamera = overview ? updateView : animateTo
      moveCamera({
        scale,
        x: stage.clientWidth / 2 - point.x * scale,
        y: stage.clientHeight / 2 - point.y * scale,
      })
    },
    [animateTo, overview, updateView],
  )

  // Zooms out (and pans) only if some of the points are outside the visible area.
  const revealPoints = useCallback(
    (points: Point[]) => {
      const stage = stageRef.current
      if (!stage || !points.length) return

      const { clientWidth: width, clientHeight: height } = stage
      const current = viewRef.current
      const margin = REVEAL_MARGIN_PX
      const isVisible = points.every((point) => {
        const x = point.x * current.scale + current.x
        const y = point.y * current.scale + current.y
        return x >= margin && x <= width - margin && y >= margin && y <= height - margin
      })
      if (isVisible) return

      const xs = points.map((point) => point.x)
      const ys = points.map((point) => point.y)
      const minX = Math.min(...xs)
      const maxX = Math.max(...xs)
      const minY = Math.min(...ys)
      const maxY = Math.max(...ys)
      const fitScale = Math.min(
        (width - 2 * margin) / Math.max(maxX - minX, 1),
        (height - 2 * margin) / Math.max(maxY - minY, 1),
      )
      const scale = clamp(Math.min(current.scale, fitScale), MIN_ZOOM, MAX_ZOOM)
      animateTo({
        scale,
        x: width / 2 - ((minX + maxX) / 2) * scale,
        y: height / 2 - ((minY + maxY) / 2) * scale,
      })
    },
    [animateTo],
  )

  useEffect(() => () => {
    cancelAnimation()
    if (inputFrameRef.current !== null) cancelAnimationFrame(inputFrameRef.current)
    inputFrameRef.current = null
  }, [cancelAnimation])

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
      if (overview) return
      cancelAnimation()

      const currentView = viewRef.current
      const point = getStagePoint(event.clientX, event.clientY)
      if (!point) return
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
      }, true)
    }

    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  }, [updateView, cancelAnimation, getStagePoint, overview])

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
    if (overview || event.button !== 0) return

    cancelAnimation()
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = getStagePoint(event.clientX, event.clientY)
    if (!point) return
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
    const point = getStagePoint(event.clientX, event.clientY)
    if (!point) return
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
      }, true)
      return
    }

    if (gesture.mode === 'pan' && pointersRef.current.size === 1) {
      updateView({
        ...gesture.startView,
        x: gesture.startView.x + point.x - gesture.startPoint.x,
        y: gesture.startView.y + point.y - gesture.startPoint.y,
      }, true)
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
    // The field geometry already fits and centers the map at unit scale.
    view: overview ? INITIAL_VIEW : view,
    isDragging,
    centerOn,
    revealPoints,
    getStagePoint,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
    },
  }
}
