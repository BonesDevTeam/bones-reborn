'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createItemFromJSON } from '../../model/Item/createItem'
import type { ItemData } from '../../model/Item/types'
import Player from '../../model/Player/Player'
import type { PlayerApiData } from '../../model/Player/types'
import type { CellObject, FieldConfig } from '../../model/Field/types'
import {
  createStaticFromApi,
  createStaticFromJSON,
} from '../../model/StaticObject/createStatic'
import type { StaticApiData } from '../../model/StaticObject/types'
import {
  applyShot,
  getShotTargets,
  setBusy,
  setFieldSize,
  setPlayers,
  setStatics,
} from '../../store/gameSlice/gameSlice'
import type { AppDispatch, RootState } from '../../store/store'
import type { Point } from '../../shared/types'
import type { ShotTarget } from '../../store/gameSlice/gameSlice'
import ControlPad from '../ControlPad/ControlPad'
import EffectLayer from '../EffectLayer/EffectLayer'
import type { ShotEffect } from '../EffectLayer/types'
import GameCanvas from '../GameCanvas/GameCanvas'
import ItemWheel from '../ItemWheel/ItemWheel'
import MessageLayer from '../MessageLayer/MessageLayer'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import useCanvasViewport from '../../hooks/useCanvasViewport/useCanvasViewport'
import './GameField.css'

const FIELD_ID = 'ship'
const FOLLOW_MARGIN = 0.25
const TAP_DISTANCE = 6

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Сервер повернув помилку ${response.status}.`)
  }

  return response.json() as Promise<T>
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export default function GameField() {
  const [config, setConfig] = useState<FieldConfig | null>(null)
  const dispatch = useDispatch<AppDispatch>()
  const slots = useSelector((state: RootState) => state.game.players)
  const currentIndex = useSelector(
    (state: RootState) => state.game.currentPlayerIndex,
  )
  const players = useMemo(
    () =>
      slots.map((slot) => ({
        player: Player.fromJSON(slot.data),
        position: slot.position,
      })),
    [slots],
  )
  const player = players[currentIndex]?.player ?? null
  const staticSlots = useSelector((state: RootState) => state.game.statics)
  const game = useSelector((state: RootState) => state.game)
  const staticSprites = useMemo<Sprite[]>(() => {
    const targets = getShotTargets(game)

    return staticSlots.map((slot) => {
      const target = targets.find(
        ({ position }) =>
          position.x === slot.position.x && position.y === slot.position.y,
      )

      return {
        src: createStaticFromJSON(slot.data).image,
        position: slot.position,
        target: target && {
          label: `${target.minDamage}–${target.maxDamage}`,
        },
      }
    })
  }, [staticSlots, game])
  const playerSprites = useMemo<Sprite[]>(
    () =>
      players.map(({ player: item, position }, index) => ({
        src: item.image,
        position,
        highlighted: index === currentIndex,
      })),
    [players, currentIndex],
  )
  const [error, setError] = useState('')
  const [playerError, setPlayerError] = useState('')
  const { stageRef, view, isDragging, centerOn, revealPoints, handlers } =
    useCanvasViewport()
  const playersRef = useRef(players)
  playersRef.current = players
  const [effect, setEffect] = useState<ShotEffect | null>(null)
  const tapRef = useRef<Point | null>(null)

  const handleTap = (clientX: number, clientY: number) => {
    const stage = stageRef.current
    const slot = game.players[currentIndex]
    if (!config || !stage || !slot || game.isBusy) return

    const rect = stage.getBoundingClientRect()
    const geometry = getFieldGeometry(config, stage.clientWidth, stage.clientHeight)
    const cell = {
      x: Math.floor(
        ((clientX - rect.left - view.x) / view.scale - geometry.gridX) /
          geometry.cellSize,
      ),
      y: Math.floor(
        ((clientY - rect.top - view.y) / view.scale - geometry.gridY) /
          geometry.cellSize,
      ),
    }
    const target = getShotTargets(game).find(
      ({ position }) => position.x === cell.x && position.y === cell.y,
    )
    if (target) fireAt(target)
  }

  const fireAt = (target: ShotTarget) => {
    const slot = game.players[currentIndex]
    if (!slot || game.isBusy || game.activeItemIndex === null) return

    const item = createItemFromJSON(slot.data.inventory[game.activeItemIndex])
    const damage = item.rollDamage()
    dispatch(setBusy(true))
    setEffect({
      from: slot.position,
      to: target.position,
      bullet: item.bullet,
      reaction: item.reactions[target.kind],
      onImpact: () => dispatch(applyShot({ target: target.position, damage })),
      onDone: () => {
        setEffect(null)
        dispatch(setBusy(false))
      },
    })
  }

  const gameRef = useRef(game)
  gameRef.current = game

  // Zoom out so the player and all valid targets of the selected item are visible.
  useEffect(() => {
    const stage = stageRef.current
    const state = gameRef.current
    const slot = state.players[state.currentPlayerIndex]
    if (!config || !stage || !slot || state.activeItemIndex === null) return

    const geometry = getFieldGeometry(config, stage.clientWidth, stage.clientHeight)
    revealPoints(
      [slot.position, ...getShotTargets(state).map(({ position }) => position)].map(
        (point) => ({
          x: geometry.gridX + (point.x + 0.5) * geometry.cellSize,
          y: geometry.gridY + (point.y + 0.5) * geometry.cellSize,
        }),
      ),
    )
  }, [config, game.activeItemIndex, revealPoints, stageRef])

  useEffect(() => {
    const stage = stageRef.current
    const entry = playersRef.current[currentIndex]
    if (!config || !stage || !entry) return

    const geometry = getFieldGeometry(
      config,
      stage.clientWidth,
      stage.clientHeight,
    )
    centerOn({
      x: geometry.gridX + (entry.position.x + 0.5) * geometry.cellSize,
      y: geometry.gridY + (entry.position.y + 0.5) * geometry.cellSize,
    })
    // Center only when the active player changes, not on every step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex])

  const currentPosition = players[currentIndex]?.position
  const viewRef = useRef(view)
  viewRef.current = view

  // The camera stays put while the player is in the central zone and catches up once they leave it.
  useEffect(() => {
    const stage = stageRef.current
    if (!config || !stage || !currentPosition) return

    const geometry = getFieldGeometry(
      config,
      stage.clientWidth,
      stage.clientHeight,
    )
    const world = {
      x: geometry.gridX + (currentPosition.x + 0.5) * geometry.cellSize,
      y: geometry.gridY + (currentPosition.y + 0.5) * geometry.cellSize,
    }
    const camera = viewRef.current
    const screenX = world.x * camera.scale + camera.x
    const screenY = world.y * camera.scale + camera.y
    const marginX = stage.clientWidth * FOLLOW_MARGIN
    const marginY = stage.clientHeight * FOLLOW_MARGIN
    const isInsideZone =
      screenX >= marginX &&
      screenX <= stage.clientWidth - marginX &&
      screenY >= marginY &&
      screenY <= stage.clientHeight - marginY

    if (!isInsideZone) centerOn(world)
    // React only to player movement, not to camera changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPosition])

  useEffect(() => {
    const controller = new AbortController()

    async function loadConfig() {
      try {
        const field = await fetchJson<FieldConfig>(
          `/api/fields/${encodeURIComponent(FIELD_ID)}`,
          controller.signal,
        )
        setConfig(field)

        dispatch(setFieldSize(field.grid))
        try {
          const placements = (kind: CellObject['kind']) =>
            field.cells.flatMap((cell) =>
              cell.objects
                .filter((object) => object.kind === kind)
                .map((object) => ({
                  name: object.name,
                  position: { x: cell.x, y: cell.y },
                })),
            )
          const loadUnique = async <T,>(
            items: { name: string }[],
            url: string,
          ) => {
            const names = [...new Set(items.map((item) => item.name))]
            const loaded = await Promise.all(
              names.map(
                async (name) =>
                  [
                    name,
                    await fetchJson<T>(
                      `${url}/${encodeURIComponent(name)}`,
                      controller.signal,
                    ),
                  ] as const,
              ),
            )
            return new Map(loaded)
          }

          const spawns = placements('playerSpawn')
          const staticPlacements = placements('static')
          const [playerDefs, staticDefs] = await Promise.all([
            loadUnique<PlayerApiData>(spawns, '/api/characters/players'),
            loadUnique<StaticApiData>(staticPlacements, '/api/statics'),
          ])
          const itemDefs = await loadUnique<ItemData>(
            [...playerDefs.values()].flatMap((def) =>
              def.startingInventory.map((name) => ({ name })),
            ),
            '/api/items',
          )

          dispatch(
            setStatics(
              staticPlacements.map(({ name, position }) => ({
                data: createStaticFromApi(staticDefs.get(name)!).toJSON(),
                position,
              })),
            ),
          )
          dispatch(
            setPlayers(
              spawns.map(({ name, position }) => {
                const def = playerDefs.get(name)!
                const startingItems = def.startingInventory.map(
                  (itemName) => itemDefs.get(itemName)!,
                )

                return {
                  data: Player.fromApi(def, startingItems).toJSON(),
                  position,
                }
              }),
            ),
          )
        } catch (loadError) {
          if (!isAbortError(loadError)) {
            setPlayerError(
              getErrorMessage(loadError, 'Не вдалося завантажити об\'єкти поля.'),
            )
          }
        }
      } catch (loadError) {
        if (!isAbortError(loadError)) {
          setError(
            getErrorMessage(
              loadError,
              'Не вдалося завантажити конфігурацію поля.',
            ),
          )
        }
      }
    }

    loadConfig()

    return () => controller.abort()
  }, [dispatch])

  if (error) {
    return <p className="game-error" role="alert">{error}</p>
  }

  return (
    <>
      <div
        ref={stageRef}
        className={`game-stage${isDragging ? ' is-dragging' : ''}`}
        {...handlers}
        onPointerDown={(event) => {
          tapRef.current = event.isPrimary
            ? { x: event.clientX, y: event.clientY }
            : null
          handlers.onPointerDown(event)
        }}
        onPointerUp={(event) => {
          const tap = tapRef.current
          tapRef.current = null
          handlers.onPointerUp(event)
          if (
            tap &&
            Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < TAP_DISTANCE
          ) {
            handleTap(event.clientX, event.clientY)
          }
        }}
      >
        {config ? (
          <div className="game-world">
            <GameCanvas config={config} view={view} />
            <SpriteLayer
              config={config}
              sprites={staticSprites}
              view={view}
              className="statics-canvas"
              label="Статичні об'єкти"
            />
            {players.length > 0 && (
              <SpriteLayer
                config={config}
                sprites={playerSprites}
                view={view}
                className="player-canvas"
                label={`Гравці: ${players
                  .map(({ player: item }) => item.displayName)
                  .join(', ')}`}
              />
            )}
            <EffectLayer config={config} view={view} effect={effect} />
          </div>
        ) : (
          <p className="game-error" role="status">Завантаження ігрового поля…</p>
        )}
      </div>
      {config && player && (
        <ControlPad
          movePoints={`${player.currentMovePoints}/${player.maxMovePoints}`}
          onShoot={fireAt}
        />
      )}
      {config && player && <ItemWheel />}
      <MessageLayer />
      {playerError && <p className="game-error" role="alert">{playerError}</p>}
    </>
  )
}
