'use client'

import { issue } from '../../store/store'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import MapTeleport from '../../model/Items/MapTeleport/MapTeleport'
import {
  getMoveBlockReason,
  getMoveTarget,
  getMapTeleportTargets,
  getShotTargets,
  getStaticInstallerPlacementTargets,
} from '../../store/gameSlice/gameSlice'
import type { Point } from '../../shared/types'
import type { MoveBlockReason } from '../../store/gameSlice/gameSlice'
import { showMessage } from '../../lib/messages/messages'
import type { AppDispatch, RootState } from '../../store/store'
import type { ControlPadProps, Direction, DirectionConfig } from './types'
import './ControlPad.css'

const END_TURN_HOLD_MS = 700

function matchesPlacement(origin: Point, position: Point, delta: Point, type: string) {
  const dx = position.x - origin.x
  const dy = position.y - origin.y
  return type === 'oilTanker' || type === 'fireGun'
    ? Math.sign(dx) === delta.x && Math.sign(dy) === delta.y
    : dx === delta.x && dy === delta.y
}

// The shot target lying in the direction of `delta` from the current player.
function getDirectionTarget(state: RootState['game'], delta: Point) {
  const origin = state.players[state.currentPlayerIndex]?.position
  if (!origin) return undefined

  return getShotTargets(state).find(
    ({ position }) =>
      Math.sign(position.x - origin.x) === delta.x &&
      Math.sign(position.y - origin.y) === delta.y,
  )
}

const BLOCK_MESSAGES: Record<MoveBlockReason, string> = {
  noPoints: 'Недостатньо очок дій',
  edge: 'Далі шляху немає',
  player: 'Прохід заблоковано',
  static: 'Прохід заблоковано',
  busy: 'Зачекайте…',
  dead: 'Персонаж вибув з гри',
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

export default function ControlPad({
  movePoints,
  onCenterPlayer,
  isRotated,
  onShoot,
  onInstallStatic,
  onMapTeleport,
}: ControlPadProps) {
  const dispatch = useDispatch<AppDispatch>()
  const game = useSelector((state: RootState) => state.game)
  const [pressed, setPressed] = useState<Set<Direction>>(new Set())
  const gameRef = useRef(game)
  gameRef.current = game
  const [isHolding, setIsHolding] = useState(false)
  const holdTimerRef = useRef<number | null>(null)
  const hasFiredRef = useRef(false)
  const hasNoPoints =
    (game.players[game.currentPlayerIndex]?.data.currentMovePoints ?? 0) <= 0

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    setIsHolding(false)
  }, [])

  useEffect(() => cancelHold, [cancelHold])

  // Ending the turn requires a long press, unless there are no points left to lose.
  const startHold = () => {
    cancelHold()
    hasFiredRef.current = false
    if (hasNoPoints) return
    setIsHolding(true)
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      hasFiredRef.current = true
      setIsHolding(false)
      dispatch(issue({ op: 'end' }))
    }, END_TURN_HOLD_MS)
  }

  const releaseHold = () => {
    if (hasFiredRef.current) {
      hasFiredRef.current = false
      return
    }
    const wasHolding = holdTimerRef.current !== null
    cancelHold()
    if (hasNoPoints) dispatch(issue({ op: 'end' }))
    else if (wasHolding) onCenterPlayer()
  }

  const onShootRef = useRef(onShoot)
  onShootRef.current = onShoot
  const onInstallStaticRef = useRef(onInstallStatic)
  onInstallStaticRef.current = onInstallStatic
  const onMapTeleportRef = useRef(onMapTeleport)
  onMapTeleportRef.current = onMapTeleport
  const tryMove = useCallback(
    (direction: Direction) => {
      const screenDelta = DIRECTIONS[direction].delta
      const delta = isRotated
        ? { x: screenDelta.y, y: -screenDelta.x }
        : screenDelta
      const state = gameRef.current

      // With an active item the arrows aim instead of move.
      if (state.activeItemIndex !== null) {
        if (state.isBusy) {
          showMessage(BLOCK_MESSAGES.busy, { type: 'error' })
          return
        }
        const activeItemData = state.players[state.currentPlayerIndex]?.data
          .inventory[state.activeItemIndex]
        const activeItem = activeItemData
          ? createItemFromJSON(activeItemData)
          : null
        if (activeItem instanceof StaticInstaller) {
          const origin = state.players[state.currentPlayerIndex]?.position
          const target = origin
            ? getStaticInstallerPlacementTargets(state).find(
                (position) =>
                  matchesPlacement(origin, position, delta, activeItem.type),
              )
            : undefined
          if (target) {
            onInstallStaticRef.current(target, activeItem.staticType)
          } else {
            showMessage('У цьому напрямку немає місця для встановлення', {
              type: 'error',
            })
          }
          return
        }
        if (activeItem instanceof MapTeleport) {
          const origin = state.players[state.currentPlayerIndex]?.position
          const targets = getMapTeleportTargets(state)
          const target = origin
            ? targets.find(
                (position) =>
                  position.x === origin.x + delta.x * 3 &&
                  position.y === origin.y + delta.y * 3,
              )
            : undefined
          if (target) {
            onMapTeleportRef.current(target)
          } else if (targets.length === 0) {
            showMessage('Немає вільних точок приземлення для мапи', {
              type: 'error',
            })
          }
          return
        }
        const target = getDirectionTarget(state, delta)
        if (target) onShootRef.current(target)
        else showMessage('У цьому напрямку немає цілі', { type: 'error' })
        return
      }

      const reason = getMoveBlockReason(state, delta)
      if (reason) showMessage(BLOCK_MESSAGES[reason], { type: 'error' })
      else {
        const target = getMoveTarget(state, delta)
        if (!target) return

        dispatch(issue({ op: 'move', ...delta }))
      }
    },
    [dispatch, isRotated],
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
    <div className="control-pad" role="group" aria-label="Керування рухом">
      {(Object.keys(DIRECTIONS) as Direction[]).map((direction) => {
        const screenDelta = DIRECTIONS[direction].delta
        const delta = isRotated
          ? { x: screenDelta.y, y: -screenDelta.x }
          : screenDelta
        const selectedItem =
          game.activeItemIndex === null
            ? undefined
            : game.players[game.currentPlayerIndex]?.data.inventory[
                game.activeItemIndex
              ]
        const selectedGameItem = selectedItem
          ? createItemFromJSON(selectedItem)
          : null
        const isStaticInstaller =
          selectedGameItem instanceof StaticInstaller
        const isMapTeleport = selectedGameItem instanceof MapTeleport
        const placementTargets = isStaticInstaller
          ? getStaticInstallerPlacementTargets(game)
          : []
        const mapTeleportTargets = isMapTeleport
          ? getMapTeleportTargets(game)
          : []
        const isBlocked =
          game.activeItemIndex === null
            ? Boolean(getMoveBlockReason(game, delta))
            : isStaticInstaller
              ? !placementTargets.some(
                  (position) =>
                    matchesPlacement(
                      game.players[game.currentPlayerIndex].position,
                      position,
                      delta,
                      selectedGameItem.type,
                    ),
                )
              : isMapTeleport
                ? !mapTeleportTargets.some(
                    (position) =>
                      position.x ===
                        (game.players[game.currentPlayerIndex]?.position.x ??
                          -1) +
                          delta.x * 3 &&
                      position.y ===
                        (game.players[game.currentPlayerIndex]?.position.y ??
                          -1) +
                          delta.y * 3,
                  )
                : !getDirectionTarget(game, delta)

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
      <button
        type="button"
        className={`control-points${isHolding ? ' is-holding' : ''}${
          hasNoPoints ? ' is-empty' : ''
        }`}
        aria-label={hasNoPoints ? 'Завершити хід' : 'Центрувати на гравці. Утримуйте, щоб завершити хід'}
        onPointerDown={startHold}
        onPointerUp={releaseHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="control-points-value">
          {movePoints}
          <img
            className="control-points-mp"
            src="/assets/UI/Icons/Units/mp.png"
            alt=""
            draggable={false}
          />
        </span>
        <img
          className="control-points-icon"
          src="/assets/UI/Icons/Units/turn.png"
          alt=""
          draggable={false}
        />
      </button>
    </div>
  )
}
