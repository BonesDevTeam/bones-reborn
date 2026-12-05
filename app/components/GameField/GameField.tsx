'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Player from '../../model/Player/Player'
import type { PlayerApiData } from '../../model/Player/types'
import type { CellObject, FieldConfig } from '../../model/Field/types'
import {
  createStaticFromApi,
  createStaticFromJSON,
} from '../../model/StaticObject/createStatic'
import type { StaticApiData } from '../../model/StaticObject/types'
import {
  setFieldSize,
  setPlayers,
  setStatics,
} from '../../store/gameSlice/gameSlice'
import type { AppDispatch, RootState } from '../../store/store'
import ControlPad from '../ControlPad/ControlPad'
import GameCanvas from '../GameCanvas/GameCanvas'
import MessageLayer from '../MessageLayer/MessageLayer'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import useCanvasViewport from '../../hooks/useCanvasViewport/useCanvasViewport'
import './GameField.css'

const FIELD_ID = 'ship'
const FOLLOW_MARGIN = 0.25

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
  const staticSprites = useMemo<Sprite[]>(
    () =>
      staticSlots.map((slot) => ({
        src: createStaticFromJSON(slot.data).image,
        position: slot.position,
      })),
    [staticSlots],
  )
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
  const { stageRef, view, isDragging, centerOn, handlers } = useCanvasViewport()
  const playersRef = useRef(players)
  playersRef.current = players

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
              spawns.map(({ name, position }) => ({
                data: Player.fromApi(playerDefs.get(name)!).toJSON(),
                position,
              })),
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
          </div>
        ) : (
          <p className="game-error" role="status">Завантаження ігрового поля…</p>
        )}
      </div>
      {config && player && (
        <ControlPad
          movePoints={`${player.currentMovePoints}/${player.maxMovePoints}`}
        />
      )}
      <MessageLayer />
      {playerError && <p className="game-error" role="alert">{playerError}</p>}
    </>
  )
}
