import type {
  PointerEvent as ReactPointerEvent,
  RefObject,
} from 'react'
import type { Point, View } from '../../shared/types'

export type Gesture =
  | { mode: 'idle' }
  | { mode: 'pan'; startPoint: Point; startView: View }
  | {
      mode: 'pinch'
      startView: View
      startDistance: number
      startCenter: Point
    }

export interface PointerHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void
}

export interface CanvasViewport {
  stageRef: RefObject<HTMLDivElement | null>
  view: View
  isDragging: boolean
  centerOn: (point: Point) => void
  revealPoints: (points: Point[]) => void
  getStagePoint: (clientX: number, clientY: number) => Point | null
  handlers: PointerHandlers
}
