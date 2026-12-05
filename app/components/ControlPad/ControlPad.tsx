'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  endTurn,
  getMoveBlockReason,
  movePlayer,
} from '../../store/gameSlice/gameSlice'
import type { MoveBlockReason } from '../../store/gameSlice/gameSlice'
import { showMessage } from '../../lib/messages/messages'
import type { AppDispatch, RootState } from '../../store/store'
import type { ControlPadProps, Direction, DirectionConfig } from './types'
import './ControlPad.css'

const BLOCK_MESSAGES: Record<MoveBlockReason, string> = {
  noPoints: 'Недостатньо очок дій',
  edge: 'Далі шляху немає',
  player: 'Прохід заблоковано',
  static: 'Прохід заблоковано',
  busy: 'Зачекайте…',
}

const DIRECTIONS: Record<Direction, DirectionConfig> = {
  up: { label: 'Вгору', delta: { x: 0, y: -1 } },
  right: { label: 'Праворуч', delta: { x: 1, y: 0 } },
  down: { label: 'Вниз', delta: { x: 0, y: 1 } },
  left: { label: 'Ліворуч', delta: { x: -1, y: 0 } },
}

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowLeft: 'left',
}

export default function ControlPad({ movePoints }: ControlPadProps) {
  const dispatch = useDispatch<AppDispatch>()
  const game = useSelector((state: RootState) => state.game)
  const [pressed, setPressed] = useState<Set<Direction>>(new Set())
  const gameRef = useRef(game)
  gameRef.current = game

  const tryMove = useCallback(
    (direction: Direction) => {
      const { delta } = DIRECTIONS[direction]
      const reason = getMoveBlockReason(gameRef.current, delta)
      if (reason) showMessage(BLOCK_MESSAGES[reason], { type: 'error' })
      else dispatch(movePlayer(delta))
    },
    [dispatch],
  )

  const setDirectionPressed = useCallback(
    (direction: Direction, isPressed: boolean) => {
      setPressed((current) => {
        if (current.has(direction) === isPressed) return current

        const next = new Set(current)
        if (isPressed) next.add(direction)
        else next.delete(direction)
        return next
      })
    },
    [],
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const direction = KEY_DIRECTIONS[event.code]
      if (!direction) return

      event.preventDefault()
      setDirectionPressed(direction, true)
      if (!event.repeat) tryMove(direction)
    }

    function handleKeyUp(event: KeyboardEvent) {
      const direction = KEY_DIRECTIONS[event.code]
      if (direction) setDirectionPressed(direction, false)
    }

    const releaseAll = () => setPressed(new Set())

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', releaseAll)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', releaseAll)
    }
  }, [setDirectionPressed, tryMove])

  return (
    <>
    <div className="control-pad" role="group" aria-label="Керування рухом">
      {(Object.keys(DIRECTIONS) as Direction[]).map((direction) => {
        const isBlocked = Boolean(
          getMoveBlockReason(game, DIRECTIONS[direction].delta),
        )

        return (
          <button
            key={direction}
            type="button"
            className={`control-arrow control-arrow-${direction}${
              isBlocked ? ' is-blocked' : ''
            }${pressed.has(direction) ? ' is-pressed' : ''}`}
            aria-label={DIRECTIONS[direction].label}
            aria-disabled={isBlocked}
            onPointerDown={() => setDirectionPressed(direction, true)}
            onPointerUp={() => setDirectionPressed(direction, false)}
            onPointerLeave={() => setDirectionPressed(direction, false)}
            onPointerCancel={() => setDirectionPressed(direction, false)}
            onClick={() => tryMove(direction)}
          />
        )
      })}
      <span className="control-points" aria-label="Очки руху">
        {movePoints}
      </span>
    </div>
      <button
        type="button"
        className="end-turn"
        onClick={() => dispatch(endTurn())}
      >
        Кінець ходу
      </button>
    </>
  )
}
