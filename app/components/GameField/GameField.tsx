'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import HealingItem from '../../model/Items/HealingItem/HealingItem'
import type { ItemData } from '../../model/Items/Item/types'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import CoreThrower from '../../model/Items/CoreThrower/CoreThrower'
import FireGun from '../../model/Items/FireGun/FireGun'
import MapTeleport from '../../model/Items/MapTeleport/MapTeleport'
import Weapon from '../../model/Items/Weapon/Weapon'
import FloorMop from '../../model/Items/FloorMop/FloorMop'
import RangedWeapon from '../../model/Items/RangedWeapon/RangedWeapon'
import RocketLauncher from '../../model/Items/RocketLauncher/RocketLauncher'
import Rifle from '../../model/Items/Rifle/Rifle'
import RazeGun from '../../model/Items/RazeGun/RazeGun'
import RumBottle from '../../model/Items/RumBottle/RumBottle'
import Player from '../../model/Characters/Player/Player'
import type { PlayerApiData } from '../../model/Characters/Player/types'
import type { CellObject, FieldConfig } from '../../model/Field/types'
import {
  createStaticFromApi,
  createStaticFromJSON,
} from '../../model/Statics/StaticObject/createStatic'
import type {
  StaticApiData,
  StaticData,
  StaticSlot,
  StaticType,
} from '../../model/Statics/StaticObject/types'
import Stairs from '../../model/Statics/Stairs/Stairs'
import {
  coreFuse, occupiedCells, planVolley, scatterCore,
} from '../../model/Statics/Core/bombardment'
import {
  landVolley,
  cannonImpact,
  activateStairs,
  applyShot,
  rocketEvent,
  finishImpact,
  floodTile,
  finishFlood,
  clearExplosionEffect,
  clearMovementRestorationEffect,
  clearOilStepEffect,
  clearFireStepEffect,
  endTurn,
  performRatAction,
  stompNest,
  getItemBlockReason,
  getChestBlockReason,
  getMoveCost,
  getCoreBounceTargets,
  getMapTeleportTargets,
  getMoveTarget,
  getShotTargets,
  getStaticInstallerPlacementTargets,
  getOilPatchPositions,
  installStatic,
  movePlayer,
  slideStep,
  openChest,
  selectItem,
  setBusy,
  setFieldSize,
  setTurnsBeforeCataclysm,
  setPlayers,
  setStatics,
  useHealingItem,
  useMapTeleport,
  throwCore,
} from '../../store/gameSlice/gameSlice'
import {
  mockBullets,
  mockReactions,
} from '../../api/animations/mockAnimations'
import type { AppDispatch, RootState } from '../../store/store'
import type { Point } from '../../shared/types'
import type { ShotTarget } from '../../store/gameSlice/gameSlice'
import getNextMove from '../../lib/ai/getNextMove'
import fetchJson from '../../lib/fetchJson/fetchJson'
import randomElement from '../../lib/randomElement/randomElement'
import { getMessages, showMessage, subscribeMessages } from '../../lib/messages/messages'
import ControlPad from '../ControlPad/ControlPad'
import TrainingGuide from '../TrainingGuide/TrainingGuide'
import EffectLayer from '../EffectLayer/EffectLayer'
import Dialog from '../Dialog/Dialog'
import HealTargetDialog from '../HealTargetDialog/HealTargetDialog'
import type { ShotEffect } from '../EffectLayer/types'
import GameCanvas from '../GameCanvas/GameCanvas'
import ItemWheel from '../ItemWheel/ItemWheel'
import MessageLayer from '../MessageLayer/MessageLayer'
import MapInfo from '../MapInfo/MapInfo'
import GameStatistics from '../GameStatistics/GameStatistics'
import getGameResult, { CHEST_LIMIT, countEnemies } from '../../model/Field/gameResult'
import { planRatAction } from '../../model/Characters/Rat/Rat'
import RatsNest from '../../model/Statics/RatsNest/RatsNest'
import PowerStation from '../../model/Statics/PowerStation/PowerStation'
import type { MapInspection } from '../MapInfo/types'
import PlayerStatus from '../PlayerStatus/PlayerStatus'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import useCanvasViewport from '../../hooks/useCanvasViewport/useCanvasViewport'
import { clearSavedGame, saveGame, type SavedGame } from '../../lib/savedGame'
import './GameField.css'

const FOLLOW_MARGIN = 0.25
const TAP_DISTANCE = 6
const LONG_PRESS_MS = 450
const STAIRS_ANIMATION_PHASE_MS = 350
const AI_ACTION_DELAY_MS = 125
const RAT_ACTION_DELAY_MS = 180
const BOARDING_BOT_NAME = 'sailor'

type SpawnStrategy = 'random' | 'map'

interface Spawn {
  name: string
  kind: CellObject['kind']
  position: Point
}

function getSpawnStrategy(mode: string): SpawnStrategy {
  if (mode === 'training') return 'map'
  if (mode === 'boarding' || mode === 'rats' || mode === 'survival') return 'random'
  throw new Error(`Невідомий режим гри: "${mode}".`)
}

function getBotSpawns(
  strategy: SpawnStrategy,
  field: FieldConfig,
  mapSpawns: Spawn[],
  statics: StaticSlot[],
  botCount: number,
): Spawn[] {
  if (botCount === 0) return []
  if (!Number.isInteger(botCount) || botCount < 1) {
    throw new Error('Кількість ботів має бути додатним цілим числом.')
  }

  const staticCells = new Set(
    statics.map(({ position }) => `${position.x},${position.y}`),
  )

  if (strategy === 'map') {
    const occupied = new Set([
      ...staticCells,
      ...mapSpawns
        .filter(({ kind }) => kind === 'playerSpawn')
        .map(({ position }) => `${position.x},${position.y}`),
    ])
    const bots = mapSpawns.filter(({ kind, position }) => {
      if (kind !== 'aiSpawn') return false
      const key = `${position.x},${position.y}`
      if (occupied.has(key)) return false
      occupied.add(key)
      return true
    })
    if (bots.length < botCount) {
      throw new Error('На карті недостатньо точок появи ботів.')
    }
    return bots.slice(0, botCount)
  }

  const occupied = new Set(
    [
      ...mapSpawns.map(({ position }) => `${position.x},${position.y}`),
      ...staticCells,
    ],
  )
  const freeCells: Point[] = []
  for (let y = 0; y < field.grid.rows; y += 1) {
    for (let x = 0; x < field.grid.columns; x += 1) {
      if (!occupied.has(`${x},${y}`)) freeCells.push({ x, y })
    }
  }
  if (freeCells.length < botCount) {
    throw new Error('На карті недостатньо вільних клітинок для ботів.')
  }

  return Array.from({ length: botCount }, (): Spawn => {
    const position = randomElement(freeCells)
    if (!position) throw new Error('Не вдалося вибрати клітинку для бота.')
    freeCells.splice(freeCells.indexOf(position), 1)
    return { name: BOARDING_BOT_NAME, kind: 'aiSpawn', position }
  })
}

interface StairsAnimationState {
  id: number
  playerIndex: number
  from: Point
  to: Point
  startedAt: number
  isRising: boolean
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export default function GameField({
  online,
  saved,
  mode,
  frigates = true,
  fieldId,
  botCount,
  turnsBeforeCataclysm,
  playerNames,
  onMenu,
}: {
  mode: string
  frigates?: boolean
  fieldId: string
  botCount: number
  turnsBeforeCataclysm: number
  playerNames: (string | null)[]
  onMenu: () => void
  saved?: SavedGame
  online?: {
    turnInfo: React.ReactNode
    turnLabel: string
    shoot: (point: Point) => void
    install: (point: Point) => void
    shot?: ShotEffect
  }
}) {
  const [config, setConfig] = useState<FieldConfig | null>(saved?.config ?? null)
  const dispatch = useDispatch<AppDispatch>()
  const store = useStore<RootState>()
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
  const game = useSelector((state: RootState) => state.game)
  useEffect(() => {
    if (!game.slide) return
    const timer = window.setTimeout(() => dispatch(slideStep(Math.random())), 85)
    return () => window.clearTimeout(timer)
  }, [game.slide, dispatch])
  const player = players[currentIndex]?.player ?? null
  const currentPlayerSlot = game.players[currentIndex]
  const isAiTurn = currentPlayerSlot?.controller === 'ai'
  const result = getGameResult(game)
  const workingStations = online ? 0 : PowerStation.countWorking(game.statics)
  const holeCount = game.survival ? game.statics.filter(s => s.data.type === 'waterHole').length : 0
  const canAct = !result && !isAiTurn && !game.flood && !online?.shot &&
    (game.pvpSeat === undefined || (game.pvpSeat === currentIndex && !game.isBusy))
  const drownRound = currentPlayerSlot?.nextDrownRound
  useEffect(() => {
    if (!canAct || drownRound === undefined) return
    const warning = drownRound === game.turnNumber + 1
      ? 'Вода підступає! Виберіться до наступного ходу, інакше почнете тонути.'
      : 'Ви тонете! Виберіться на суху палубу.'
    showMessage(warning, { type: 'error', duration: 3500 })
  }, [canAct, currentIndex, drownRound, game.turnNumber])
  const enemyCount = countEnemies(game)
  const activeItemData =
    !result && currentPlayerSlot && game.activeItemIndex !== null
      ? currentPlayerSlot.data.inventory[game.activeItemIndex]
      : undefined
  const activeItem = activeItemData
    ? createItemFromJSON(activeItemData)
    : null
  const healingItem =
    activeItem instanceof HealingItem ? activeItem : null
  const staticSlots = useSelector((state: RootState) => state.game.statics)
  const [staticTemplates, setStaticTemplates] = useState<
    Partial<Record<StaticType, StaticData>>
  >(saved?.statics ?? {})
  const [itemTemplates, setItemTemplates] = useState<Map<string, ItemData>>(() => new Map(saved?.items))
  const [stairsAnimation, setStairsAnimation] =
    useState<StairsAnimationState | null>(null)
  const stairsAnimationIdRef = useRef(0)
  const aiEscapeStairsTargetRef = useRef<Point | null>(null)
  const [isRotated, setIsRotated] = useState(false)
  const [selectedCannon, setSelectedCannon] = useState<Point | null>(null)
  const [warnings, setWarnings] = useState<{ id: number; position: Point }[]>([])
  const staticSprites = useMemo<Sprite[]>(() => {
    const targets = canAct ? getShotTargets(game) : []

    const sprites = staticSlots.map((slot) => {
      const target = targets.find(
        ({ position }) =>
          position.x === slot.position.x && position.y === slot.position.y,
      )
      const staticObject = createStaticFromJSON(slot.data)
      const selected = !!slot.data.cannon && !!slot.data.currentHp &&
        selectedCannon?.x === slot.position.x && selectedCannon.y === slot.position.y
      return {
        controlZone: selected ? slot.data.cannon : undefined,
        src: staticObject instanceof RatsNest && staticObject.currentHp && RatsNest.isReady(game, slot.position)
          ? staticObject.images.full : staticObject.image,
        powerStation: staticObject.type === 'powerStation' && staticObject.state !== 'zero',
        hostile: selected || !!slot.data.cannon && !!slot.data.currentHp && warnings.some(({ position }) =>
          position.x === slot.position.x && position.y === slot.position.y),
        water: staticObject.type === 'water' ? staticObject.images : undefined,
        ice: staticObject.type === 'ice' ? staticObject.images : undefined,
        fire: slot.data.type === 'fire' ? slot.data.fireLevel ?? 1 : undefined,
        position: slot.position,
        size: staticObject.size,
        interactable:
          slot.data.type === 'ratsNest'
          ? canAct && !!slot.data.currentHp && RatsNest.canStomp(game, slot.position)
          :
          slot.data.type === 'chest' &&
          canAct &&
          game.activeItemIndex === null &&
          !!currentPlayerSlot &&
          currentPlayerSlot.controller !== 'ai' &&
          Math.abs(currentPlayerSlot.position.x - slot.position.x) +
            Math.abs(currentPlayerSlot.position.y - slot.position.y) === 1 &&
          !!slot.data.chest?.remainingItems[0] &&
          !getChestBlockReason(game, slot.position) &&
          itemTemplates.has(slot.data.chest.remainingItems[0]),
        target:
          target?.kind === 'static' && !target.work && !target.mopAction && slot.data.type !== 'oil' &&
          !(activeItem instanceof RocketLauncher)
            ? { label: target.minDamage === target.maxDamage
                ? String(target.maxDamage) : `${target.minDamage}–${target.maxDamage}` }
            : undefined,
      }
    })
    if (activeItem instanceof RocketLauncher) {
      return [...sprites, ...targets.filter(({ kind }) => kind === 'static')
        .map(({ position }) => ({ position, target: {} }))]
    }
    if (activeItem instanceof FloorMop) {
      return [...sprites, ...targets.map(({ position, mopAction }) => ({
        position, placementMarker: true,
        target: { label: mopAction === 'clean' ? 'Прибрати' : 'Штовхнути' },
      }))]
    }
    if (activeItem?.type === 'hammer') {
      return [
        ...sprites,
        ...targets.filter((target) => target.work).map(({ position, work, minDamage, maxDamage }) => ({
          position,
          placementMarker: true,
          target: {
            label: work === 'boards' ? 'Дошки' : work === 'box' ? 'Ящик'
              : work === 'patch' ? 'Залатати'
              : minDamage === maxDamage ? `+${minDamage}` : `+${minDamage}–${maxDamage}`,
          },
        })),
      ]
    }
    if (activeItem instanceof MapTeleport) {
      return [
        ...sprites,
        ...getMapTeleportTargets(game).map((position) => ({
          position,
          placementMarker: true,
        })),
      ]
    }
    if (!(activeItem instanceof StaticInstaller)) return sprites

    return [
      ...sprites,
      ...getStaticInstallerPlacementTargets(game).map((position) =>
        activeItem.stats.playerDamage ? { position, target: {} } : { position, placementMarker: true },
      ),
    ]
  }, [staticSlots, game, activeItem, currentPlayerSlot, itemTemplates, canAct, warnings, selectedCannon])
  const { otherPlayerSprites, currentPlayerSprites } = useMemo(() => {
    const targets = canAct ? getShotTargets(game) : []
    const otherPlayerSprites: Sprite[] = []
    const currentPlayerSprites: Sprite[] = []

    slots.forEach((slot, index) => {
      if (slot.data.lives <= 0 || slot.isRespawning) return
      const { player: item, position } = players[index]
      const target = targets.find(
        ({ position: targetPosition }) =>
          targetPosition.x === position.x && targetPosition.y === position.y,
      )

      const sprite: Sprite = {
        src: item.image,
        position,
        hostile: game.pvpSeat !== undefined ? index !== game.pvpSeat : slot.controller === 'ai',
        opponent: game.pvpSeat !== undefined && index !== game.pvpSeat && slot.controller !== 'ai',
        activeTurn: index === currentIndex && !result,
        highlighted:
          (game.pvpSeat !== undefined ? index === game.pvpSeat : canAct && index === currentIndex) &&
          slot.controller !== 'ai' &&
          stairsAnimation?.playerIndex !== index,
        target: target && !target.mopAction
          ? target.kind === 'static'
            ? { label: `${target.minDamage}–${target.maxDamage}` }
            : {}
          : undefined,
        teleport:
          stairsAnimation?.playerIndex === index
            ? {
                ...stairsAnimation,
                phaseDuration: STAIRS_ANIMATION_PHASE_MS,
                onRise: () => {
                  setStairsAnimation((current) =>
                    current?.id === stairsAnimation.id
                      ? { ...current, isRising: true }
                      : current,
                  )
                },
                onComplete: () => {
                  setStairsAnimation((current) =>
                    current?.id === stairsAnimation.id ? null : current,
                  )
                  dispatch(setBusy(false))
                },
              }
            : undefined,
      }

      if (index === currentIndex) {
        currentPlayerSprites.push(sprite)
      } else {
        otherPlayerSprites.push(sprite)
      }
    })

    return { otherPlayerSprites, currentPlayerSprites }
  }, [slots, players, currentIndex, game, stairsAnimation, dispatch, canAct, result])
  const worldSprites = useMemo(
    () => [...staticSprites, ...otherPlayerSprites, ...currentPlayerSprites],
    [staticSprites, otherPlayerSprites, currentPlayerSprites],
  )
  const [error, setError] = useState('')
  const [playerError, setPlayerError] = useState('')
  const [localEffect, setEffect] = useState<ShotEffect | null>(null)
  const onlineShot = online?.shot
  const effect = onlineShot ?? localEffect
  const floodInProgress = !!game.flood || !!onlineShot?.flood
  const caption = floodInProgress ? 'Вода прибуває'
    : effect?.coreFlight || (game.pendingCores > 0 && !game.explosionEffect)
      ? 'Летить ядро' : null
  const overview = floodInProgress || game.pendingCores > 0 || !!effect?.volleyPaths
  const cameraOverview = overview || (isAiTurn && !result)
  const {
    stageRef,
    view,
    isDragging,
    centerOn,
    revealPoints,
    getStagePoint,
    handlers,
  } = useCanvasViewport(isRotated, cameraOverview)
  const playersRef = useRef(players)
  playersRef.current = players
  const fireStep = useMemo<ShotEffect | null>(() => {
    const position = game.fireStepEffect
    if (!position) return null
    return {
      from: position,
      to: position,
      reaction: mockReactions.fireSplash,
      onImpact: () => {},
      onDone: () => { dispatch(clearFireStepEffect()) },
    }
  }, [game.fireStepEffect, dispatch])
  const tapRef = useRef<Point | null>(null)
  const longPressTimerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)
  const [mapInspection, setMapInspection] = useState<MapInspection | null>(null)
  const [stompTarget, setStompTarget] = useState<Point | null>(null)
  const [showStats, setShowStats] = useState(false)
  const [reviewingMap, setReviewingMap] = useState(false)
  const statsOpen = showStats || (!!result && !game.isBusy && !onlineShot && !reviewingMap)

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  const getCellAtClient = (clientX: number, clientY: number): Point | null => {
    const stage = stageRef.current
    if (!config || !stage) return null

    const point = getStagePoint(clientX, clientY)
    if (!point) return null
    const geometry = getFieldGeometry(config, stage.clientWidth, stage.clientHeight)
    return {
      x: Math.floor(
        ((point.x - view.x) / view.scale - geometry.gridX) /
          geometry.cellSize,
      ),
      y: Math.floor(
        ((point.y - view.y) / view.scale - geometry.gridY) /
          geometry.cellSize,
      ),
    }
  }

  const throwCoreAt = (target: Point) => {
    if (online) {
      if (canAct && !effect) online.install(target)
      return
    }
    const state = store.getState().game
    const slot = state.players[state.currentPlayerIndex]
    const itemIndex = state.activeItemIndex
    const itemData =
      itemIndex === null ? undefined : slot?.data.inventory[itemIndex]
    if (!slot || itemIndex === null || !itemData) return

    const item = createItemFromJSON(itemData)
    if (!(item instanceof CoreThrower)) return

    const isValidTarget = getStaticInstallerPlacementTargets(state, itemIndex).some(
      (candidate) => candidate.x === target.x && candidate.y === target.y,
    )
    if (!isValidTarget) {
      showMessage('Тут не можна встановити об’єкт', { type: 'error' })
      return
    }

    const data = staticTemplates.core
    if (!data) {
      showMessage('Не вдалося завантажити дані ядра', { type: 'error' })
      return
    }

    const fieldSize = state.fieldSize
    if (!fieldSize) return
    const landing = scatterCore(target, fieldSize, occupiedCells(state))

    const bounce = randomElement(getCoreBounceTargets(state, landing))
    const destination = bounce ?? landing
    const fuseTurnsRemaining = coreFuse(state)
    dispatch(setBusy(true))
    setEffect({
      coreFlight: true,
      from: slot.position,
      to: destination,
      flightPath: bounce
        ? [slot.position, landing, bounce]
        : [slot.position, landing],
      bounce: !!bounce,
      bullet: mockBullets.dynamiteFlip,
      reaction: mockReactions.airPoof,
      onImpact: () =>
        dispatch(
          throwCore({
            target,
            landing,
            position: destination,
            data,
            fuseTurnsRemaining,
          }),
        ),
      onDone: () => {
        setEffect(null)
        dispatch(setBusy(false))
      },
    })
  }

  const ownInventory = game.pvpSeat === undefined ? undefined : game.players[game.pvpSeat]?.data.inventory
  const previousInventory = useRef(ownInventory)
  useEffect(() => {
    const before = previousInventory.current
    previousInventory.current = ownInventory
    if (!before || !ownInventory || ownInventory.length <= before.length) return
    const item = ownInventory[ownInventory.length - 1]
    showMessage('Отримано:', { image: { src: item.image, alt: item.displayName } })
  }, [ownInventory, showMessage])

  const handleTap = (clientX: number, clientY: number) => {
    if (!canAct) return
    const slot = game.players[currentIndex]
    if (!slot || game.isBusy || slot.controller === 'ai') return

    const cell = getCellAtClient(clientX, clientY)
    if (!cell) return
    if (activeItem instanceof MapTeleport) {
      const target = getMapTeleportTargets(game).find(
        (position) => position.x === cell.x && position.y === cell.y,
      )
      if (target) {
        teleportWithMap(target)
      }
      return
    }
    if (activeItem instanceof StaticInstaller) {
      if (
        getStaticInstallerPlacementTargets(game).some(
          (target) => target.x === cell.x && target.y === cell.y,
        )
      ) {
        if (activeItem instanceof CoreThrower) {
          throwCoreAt(cell)
        } else {
          installStaticAt(cell, activeItem.staticType)
        }
      } else {
        showMessage('Тут не можна встановити об’єкт', { type: 'error' })
      }
      return
    }

    const target = getShotTargets(game).find(
      ({ position }) => position.x === cell.x && position.y === cell.y,
    )
    if (target) {
      fireAt(target)
      return
    }
    if (game.activeItemIndex !== null) return

    const state = store.getState().game
    const cannon = state.statics.find(s => s.data.cannon && s.data.currentHp &&
      s.position.x === cell.x && s.position.y === cell.y)
    if (cannon) {
      setSelectedCannon(previous => previous?.x === cell.x && previous.y === cell.y ? null : cell)
      return
    }
    if (state.stolenChests != null && state.statics.some(s =>
      s.data.type === 'ratsNest' && s.data.currentHp &&
      s.position.x === cell.x && s.position.y === cell.y)) {
      if (RatsNest.canStomp(state, cell)) setStompTarget(cell)
      else showMessage(slot.data.currentMovePoints
        ? 'Підійдіть впритул до гнізда, щоб розтоптати його.'
        : 'Не залишилося очок руху.', { type: 'error' })
      return
    }
    const chest = state.statics.find(
      (candidate) =>
        candidate.data.type === 'chest' &&
        candidate.position.x === cell.x &&
        candidate.position.y === cell.y,
    )
    if (!chest) return
    const reason = getChestBlockReason(state, cell)
    if (reason) {
      const objectName =
        chest.data.name === 'instruments' ? 'верстака' :
          chest.data.name === 'chArmor' ? 'стійки з одягом' : 'скрині'
      const messages = {
        busy: 'Зачекайте…',
        dead: 'Персонаж вибув з гри',
        tooFar: `Підійдіть до ${objectName}`,
        covered: `Доступ до ${objectName} перекрито`,
        empty: 'Тут пусто',
        inventoryFull: 'Інвентар заповнений',
        noPoints: 'Недостатньо очок дій',
        notChest:
          chest.data.name === 'chArmor'
            ? 'Стійку не знайдено'
            : 'Скриню не знайдено',
      }
      showMessage(messages[reason], { type: 'error' })
      return
    }
    const name = chest.data.chest?.remainingItems[0]
    const item = name ? itemTemplates.get(name) : undefined
    if (!item) {
      showMessage('Не вдалося завантажити предмет зі скрині', { type: 'error' })
      return
    }
    const inventoryBefore = state.players[currentIndex].data.inventory.length
    dispatch(openChest({ position: cell, item }))
    if (online) return
    if (store.getState().game.players[currentIndex].data.inventory.length > inventoryBefore) {
      showMessage('Отримано:', {
        image: { src: item.image, alt: item.displayName },
      })
    } else {
      showMessage('Не вдалося відкрити скриню. Спробуйте оновити сторінку.', {
        type: 'error',
      })
    }
  }

  const handleLongPress = (clientX: number, clientY: number) => {
    const cell = getCellAtClient(clientX, clientY)
    if (!cell) return

    const playersAtCell = game.players.filter(
      (slot) =>
        slot.data.lives > 0 &&
        !slot.isRespawning &&
        slot.position.x === cell.x &&
        slot.position.y === cell.y,
    )
    const staticsAtCell = staticSlots.filter(
      (slot) => slot.position.x === cell.x && slot.position.y === cell.y,
    )
    if (currentPlayerSlot && (playersAtCell.length || staticsAtCell.length)) {
      setMapInspection({
        kind: 'cell',
        moveCost: staticsAtCell.every(({ data }) => createStaticFromJSON(data).isPassable)
          ? getMoveCost(game, cell, Player.fromJSON(currentPlayerSlot.data))
          : null,
        players: playersAtCell.map((slot) => slot.data),
        statics: staticsAtCell.map((slot) => slot.data),
        position: cell,
      })
    }
  }

  const installStaticAt = (position: Point, staticType: StaticType) => {
    if (online) {
      if (canAct && !effect) online.install(position)
      return
    }
    const data = staticTemplates[staticType]
    if (!data) {
      showMessage('Не вдалося завантажити дані об’єкта', { type: 'error' })
      return
    }
    const state = store.getState().game
    const slot = state.players[state.currentPlayerIndex]
    const fireGun = state.activeItemIndex !== null &&
      slot?.data.inventory[state.activeItemIndex]?.type === 'fireGun'
    if (staticType === 'oil' || fireGun) {
      if (!state.fieldSize) return
      if (!slot || !getStaticInstallerPlacementTargets(state).some(
        (point) => point.x === position.x && point.y === position.y,
      )) return

      const destinations = fireGun
        ? FireGun.getFlames(slot.position, position, state.fieldSize).map((flame) => flame.position)
        : getOilPatchPositions(state, position)
      if (!destinations.length) return
      dispatch(setBusy(true))
      setEffect({
        from: slot.position,
        to: position,
        extraBulletTargets: fireGun ? [] : destinations.slice(1),
        reactionCenters: destinations,
        bullet: fireGun ? mockBullets.fireBullet : mockBullets.oilBullet,
        reaction: fireGun ? mockReactions.fireSplash : mockReactions.oilSplash,
        onImpact: () => dispatch(installStatic({
          position, data, oilDrops: fireGun ? undefined : destinations,
        })),
        onDone: () => {
          setEffect(null)
          dispatch(setBusy(false))
        },
      })
      return
    }
    dispatch(installStatic({ position, data }))
  }

  const fireAt = (target: ShotTarget) => {
    const slot = game.players[currentIndex]
    if (!slot || game.isBusy || game.activeItemIndex === null) return
    if (online) {
      if (canAct && !effect) online.shoot(target.position)
      return
    }

    const item = createItemFromJSON(slot.data.inventory[game.activeItemIndex])
    if (item instanceof FloorMop) {
      dispatch(setBusy(true))
      setEffect({
        from: slot.position,
        to: target.position,
        reaction: item.reactions![target.kind],
        onImpact: () => dispatch(applyShot({ target: target.position, kind: target.kind, damage: 0 })),
        onDone: () => {
          setEffect(null)
          if (target.kind === 'player') dispatch(finishImpact(Math.random()))
          else dispatch(setBusy(false))
        },
      })
      return
    }
    if (!(item instanceof Weapon)) return
    if (item instanceof RocketLauncher) {
      const rocketHits = item.rollHits(game, target.position)
      dispatch(setBusy(true))
      setEffect({
        impactHits: rocketHits,
        from: slot.position,
        to: target.position,
        arcHeight: 1.5,
        bullet: item.bullet,
        reaction: item.reactions.static,
        onImpact: () => dispatch(applyShot({
          target: target.position, kind: 'static', damage: 0, explosionSeed: Math.random(), rocketHits,
        })),
        onDone: () => {
          setEffect(null)
          dispatch(finishImpact(Math.random()))
        },
      })
      return
    }
    if (item instanceof RazeGun) {
      const { end, events } = item.plan(game, target.position)
      dispatch(setBusy(true))
      dispatch(applyShot({ target: target.position, kind: target.kind, damage: 0 }))
      setEffect({
        from: slot.position,
        to: end,
        bullet: item.bullet,
        reaction: item.reactions.player,
        reactionCenters: [],
        events: events.map((event) => ({
          at: event.at,
          position: event.position,
          reaction: event.kind === 'push' ? undefined : item.reactions[event.kind],
          hitBodyPart: event.kind === 'player' ? event.part : undefined,
          apply: () => dispatch(rocketEvent(event)),
        })),
        onImpact: () => {},
        onDone: () => {
          setEffect(null)
          dispatch(finishImpact(Math.random()))
        },
      })
      return
    }
    const buildType = target.work === 'patch' ? 'boards' : target.work
    const buildTemplate = buildType === 'boards' || buildType === 'box'
      ? staticTemplates[buildType] : undefined
    const distance =
      Math.abs(target.position.x - slot.position.x) +
      Math.abs(target.position.y - slot.position.y)
    const bodyPart =
      target.kind === 'player' ? item.rollBodyPart(distance) : undefined
    const damage =
      target.kind === 'player' ? item.stats.playerDamage : item.rollDamage()
    const healedBodyPart =
      item instanceof RumBottle
        ? randomElement(Player.fromJSON(slot.data).woundedBodyParts)
        : null
    const reaction =
      target.kind === 'player' && !bodyPart
        ? item.reactions.miss
        : item.reactions[target.kind]
    dispatch(setBusy(true))
    setEffect({
      from: slot.position,
      to: target.position,
      bullet: item.bullet,
      reaction,
      hitBodyPart: bodyPart,
      onImpact: () =>
        dispatch(
          applyShot({
            target: target.position,
            kind: target.kind,
            buildTemplate,
            damage,
            bodyPart,
            healedBodyPart,
          }),
        ),
      onDone: () => {
        setEffect(null)
        dispatch(setBusy(false))
      },
    })
  }

  const gameRef = useRef(game)
  gameRef.current = game
  const holes = game.flood?.holes
  const paths = game.flood?.paths
  const floodEffect = useMemo<ShotEffect | null>(() => {
    if (!holes?.length || !paths) return null
    const events: NonNullable<ShotEffect['events']> = []
    const bubbles = new Set<string>()
    paths.forEach((path, index) => {
      const interval = 300 * Math.min(1, 8 / path.length)
      for (let i = 1; i < path.length; i++) {
        const position = path[i]
        const at = 780 + (i - 1) * interval
        const last = i === path.length - 1
        const key = `${position.x},${position.y},${at}`
        const reaction = !last && bubbles.has(key) ? undefined : mockReactions.waterBubble
        bubbles.add(key)
        events.push({
          at, position, reaction,
          apply: () => dispatch(floodTile({ pathIndex: index, step: i })),
        })
      }
    })
    return {
      from: holes[0], to: holes[0],
      reaction: mockReactions.holeWater,
      reactionCenters: holes,
      events: events.sort((a, b) => a.at - b.at),
      onImpact: () => {},
      onDone: () => dispatch(finishFlood(Math.random())),
    }
  }, [holes, paths, dispatch])
  const announced = useRef(saved?.game.cataclysms.at(-1)?.round ?? 0)
  const disasters = game.cataclysms
  useEffect(() => {
    const latest = disasters[disasters.length - 1]
    if (!latest || latest.round === announced.current || result) return
    announced.current = latest.round
    const count = disasters.filter(event => event.kind === latest.kind).length
    const message = latest.kind === 'reef'
      ? count === 1
        ? 'Рифи! Кіль зі скреготом налетів на скелі. Крізь пробоїну в трюм ринула вода!'
        : 'Знову рифи! Днище тріснуло ще в одному місці. Вода прибуває!'
      : count === 1
        ? 'З туману виринув чорний фрегат. Ядро летить просто на палубу! Пригніться!'
        : `Ще один фрегат зайшов нам за корму! Пригніться, матроси! Ворожих кораблів уже ${count}!`
    showMessage(message, { duration: 6500 })
  }, [disasters, result])

  useEffect(() => {
    const data = staticTemplates.core
    if (!data || !game.pendingCores || game.explosionEffect || effect || statsOpen || result) return
    const shots = planVolley(game)
    const first = shots[0]
    if (!first) {
      dispatch(landVolley({ data, shots: [] }))
      dispatch(setBusy(false))
      return
    }
    setEffect({
      coreFlight: true,
      from: first.path[0],
      to: first.position,
      volleyPaths: shots.map(({ path }) => path),
      reactionCenters: shots.map(({ position }) => position),
      bullet: mockBullets.dynamiteFlip,
      reaction: mockReactions.airPoof,
      onImpact: () => dispatch(landVolley({ data, shots })),
      onDone: () => {
        setEffect(null)
        dispatch(setBusy(false))
      },
    })
  }, [game, staticTemplates, effect, statsOpen, result, dispatch])
  const fireAtRef = useRef(fireAt)
  fireAtRef.current = fireAt

  useEffect(() => {
    const explosion = game.explosionEffect
    if (!config || !explosion?.centers.length) return

    setEffect({
      from: explosion.centers[0],
      to: explosion.centers[0],
      reactionCenters: explosion.centers,
      reaction: explosion.reaction,
      onImpact: () => {},
      onDone: () => {
        setEffect(null)
        dispatch(clearExplosionEffect())
      },
    })
  }, [config, game.explosionEffect, dispatch])

  useEffect(() => {
    const position = game.movementRestorationEffect
    if (!config || !position) return

    setEffect({
      from: position,
      to: position,
      reaction: mockReactions.eating,
      onImpact: () => {},
      onDone: () => {
        setEffect(null)
        dispatch(clearMovementRestorationEffect())
      },
    })
  }, [config, game.movementRestorationEffect, dispatch])

  useEffect(() => {
    const position = game.oilStepEffect
    if (!config || !position) return

    setEffect({
      from: position,
      to: position,
      reaction: mockReactions.oilSplash,
      onImpact: () => {},
      onDone: () => {
        setEffect(null)
        dispatch(clearOilStepEffect())
      },
    })
  }, [config, game.oilStepEffect, dispatch])

  useEffect(() => subscribeMessages(() => {
    const visible = getMessages()
    setWarnings(current => {
      const active = current.filter(w => visible.some(message => message.id === w.id))
      return active.length === current.length ? current : active
    })
  }), [])

  useEffect(() => {
    const guns = game.cannonWarning
    if (!guns?.length) return
    const names = [...new Set(guns.map(gun => gun.name))]
    const id = showMessage(`Обережно! Попереду зона вогню — ${names.join(', ')}.`, {
      type: 'error', duration: 3000,
    })
    setWarnings(current => [...current, ...guns.map(({ position }) => ({ id, position }))])
  }, [game.cannonWarning])

  useEffect(() => {
    const shot = game.cannonShot
    if (!shot || effect || game.oilStepEffect || statsOpen || !config) return
    const { from, to } = shot
    const item = itemTemplates.get(shot.weapon)
    if (!item) return
    const weapon = createItemFromJSON(item)
    const seed = Math.random()
    const onDone = () => {
      setEffect(null)
      dispatch(finishImpact(Math.random()))
    }
    if (weapon instanceof Rifle) {
      const index = game.players.findIndex(p => p.data.lives > 0 && !p.isRespawning &&
        p.position.x === to.x && p.position.y === to.y)
      const part = index < 0 ? null : weapon.rollBodyPart(Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)))
      const hits = part ? [{ index, position: to, part }] : []
      setEffect({
        from, to, bullet: weapon.bullet, impactHits: hits,
        reaction: part ? weapon.reactions.player : index < 0 ? weapon.reactions.static : weapon.reactions.miss,
        onImpact: () => dispatch(cannonImpact({ item, hits, seed })), onDone,
      })
    } else if (weapon instanceof RocketLauncher) {
      const hits = weapon.rollHits(game, to)
      setEffect({
        from, to, bullet: weapon.bullet, arcHeight: 1.5,
        impactHits: hits, reaction: weapon.reactions.static,
        onImpact: () => dispatch(cannonImpact({ item, hits, seed })), onDone,
      })
    } else {
      const drops = getOilPatchPositions(game, to)
      setEffect({
        from, to, extraBulletTargets: drops.slice(1), reactionCenters: drops,
        bullet: mockBullets.oilBullet, reaction: mockReactions.oilSplash,
        onImpact: () => dispatch(cannonImpact({ item, drops, oil: staticTemplates.oil, seed })), onDone,
      })
    }
  }, [game, effect, config, statsOpen, itemTemplates, staticTemplates, dispatch])

  const teleportWithMap = (target: Point) => {
    const state = store.getState().game
    const slot = state.players[state.currentPlayerIndex]
    if (
      !slot ||
      !getMapTeleportTargets(state).some(
        (position) => position.x === target.x && position.y === target.y,
      )
    ) return

    dispatch(useMapTeleport({
      delta: {
        x: (target.x - slot.position.x) / 3,
        y: (target.y - slot.position.y) / 3,
      },
    }))
  }

  useEffect(() => {
    const state = store.getState().game
    if (state.pvpSeat !== undefined || !config || state.isBusy || result || statsOpen) return

    for (const [playerIndex, slot] of state.players.entries()) {
      if (slot.data.lives <= 0 || slot.isRespawning) continue
      if (slot.rat) continue
      const destination = Stairs.getDestination(state, slot.position, playerIndex)
      if (!destination) continue

      dispatch(activateStairs({ playerIndex, destination }))
      if (slot.controller === 'ai') aiEscapeStairsTargetRef.current = null
      const id = stairsAnimationIdRef.current + 1
      stairsAnimationIdRef.current = id
      setStairsAnimation({
        id,
        playerIndex,
        from: slot.position,
        to: destination,
        startedAt: performance.now(),
        isRising: false,
      })
      break
    }
  }, [config, game, dispatch, store, result, statsOpen])

  const savedTurn = useRef(saved ? `${saved.game.turnNumber}/${saved.game.currentPlayerIndex}` : '')
  useEffect(() => {
    // Stairs and other automatic actions can dispatch earlier in this same render.
    if (mode === 'training' || mode === 'pvp') return
    if (!config || game !== store.getState().game || game.isBusy || !currentPlayerSlot) return
    if (result) {
      if (savedTurn.current !== 'finished') {
        savedTurn.current = 'finished'
        if (!clearSavedGame()) showMessage('Не вдалося видалити збереження.', { type: 'error' })
      }
      return
    }
    const turn = `${game.turnNumber}/${game.currentPlayerIndex}`
    if (savedTurn.current === turn || isAiTurn || currentPlayerSlot.isRespawning ||
        currentPlayerSlot.data.lives <= 0 || game.flood || game.pendingCores || game.cannonShot ||
        !staticTemplates.core || !itemTemplates.size) return
    savedTurn.current = turn
    const ok = saveGame({
      setup: { mode, fieldId, botCount, playerNames, turnsBeforeCataclysm, frigates },
      config, items: [...itemTemplates], statics: staticTemplates,
      game: {
        ...game, activeItemIndex: null, cannonWarning: undefined,
        fireStepEffect: null, oilStepEffect: null, movementRestorationEffect: null,
      },
    })
    if (!ok) showMessage('Не вдалося зберегти гру в браузері.', { type: 'error' })
  }, [game, config, store, currentPlayerSlot, result, isAiTurn, mode, fieldId, botCount, frigates,
    playerNames, turnsBeforeCataclysm, itemTemplates, staticTemplates])

  useEffect(() => {
    if (
      game.pvpSeat !== undefined || statsOpen || result || game.isBusy ||
      game.players[game.currentPlayerIndex]?.controller !== 'ai'
    ) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      const state = gameRef.current
      const slot = state.players[state.currentPlayerIndex]
      if (state.isBusy || slot?.controller !== 'ai') return
      if (slot.data.lives <= 0) {
        dispatch(endTurn())
        return
      }

      const hasLivingHuman = state.players.some(
        (candidate) =>
          candidate.controller !== 'ai' && candidate.data.lives > 0,
      )
      if (!hasLivingHuman) return

      if (slot.rat) {
        const action = planRatAction(state)
        if (action.kind === 'wait') dispatch(endTurn())
        else if (action.kind !== 'move') dispatch(performRatAction(action))
        else if (getMoveTarget(state, action.delta)) dispatch(movePlayer({ delta: action.delta }))
        else dispatch(endTurn())
        return
      }

      const hasRangedAmmo = slot.data.inventory.some((itemData) => {
        const item = createItemFromJSON(itemData)
        return item instanceof RangedWeapon && item.canUse
      })
      if (hasRangedAmmo) aiEscapeStairsTargetRef.current = null

      if (hasRangedAmmo && state.activeItemIndex === null) {
        const weaponIndex = slot.data.inventory.findIndex(
          (item, index) =>
            createItemFromJSON(item) instanceof Weapon &&
            !getItemBlockReason(state, index),
        )
        if (weaponIndex !== -1) {
          dispatch(selectItem(weaponIndex))
          return
        }
      }

      const target = hasRangedAmmo
        ? getShotTargets(state)
            .filter((shotTarget) => shotTarget.kind === 'player')
            .sort((first, second) => {
              const firstDistance =
                Math.abs(first.position.x - slot.position.x) +
                Math.abs(first.position.y - slot.position.y)
              const secondDistance =
                Math.abs(second.position.x - slot.position.x) +
                Math.abs(second.position.y - slot.position.y)
              return firstDistance - secondDistance
            })[0]
        : undefined
      if (target) {
        fireAtRef.current(target)
        return
      }

      let movePlan: ReturnType<typeof getNextMove>
      if (hasRangedAmmo) {
        movePlan = getNextMove(state, 'approach')
      } else if (aiEscapeStairsTargetRef.current) {
        movePlan = getNextMove(
          state,
          'stairs',
          aiEscapeStairsTargetRef.current,
        )
        if (!movePlan.delta) {
          aiEscapeStairsTargetRef.current = null
          movePlan = getNextMove(state, 'escape')
        }
      } else {
        movePlan = getNextMove(state, 'escape')
        if (movePlan.stairsTarget) {
          aiEscapeStairsTargetRef.current = movePlan.stairsTarget
        }
      }

      const delta = movePlan.delta
      const destination = delta ? getMoveTarget(state, delta) : null
      if (delta && destination) {
        dispatch(movePlayer({ delta }))
        return
      }

      dispatch(endTurn())
    }, game.players[game.currentPlayerIndex]?.rat ? RAT_ACTION_DELAY_MS : AI_ACTION_DELAY_MS)

    return () => window.clearTimeout(timeoutId)
  }, [game, dispatch, statsOpen, result])

  useEffect(
    () => () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current)
      }
    },
    [],
  )

  // Zoom out so the player and all valid targets of the selected item are visible.
  useEffect(() => {
    const stage = stageRef.current
    const state = gameRef.current
    const slot = state.players[state.currentPlayerIndex]
    if (!config || !stage || !slot || slot.controller === 'ai' || state.activeItemIndex === null || state.isBusy) return

    const geometry = getFieldGeometry(
      config,
      stage.clientWidth,
      stage.clientHeight,
    )
    revealPoints(
      [
        slot.position,
        ...getShotTargets(state).map(({ position }) => position),
        ...getMapTeleportTargets(state),
        ...getStaticInstallerPlacementTargets(state),
      ].map(
        (point) => ({
          x: geometry.gridX + (point.x + 0.5) * geometry.cellSize,
          y: geometry.gridY + (point.y + 0.5) * geometry.cellSize,
        }),
      ),
    )
  }, [config, game.activeItemIndex, isRotated, revealPoints, stageRef])

  function centerOnPlayer() {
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
  }

  useEffect(() => {
    if (!cameraOverview && !isAiTurn && gameRef.current.activeItemIndex === null) centerOnPlayer()
    // Center when the active player or map orientation changes, not on every step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, isRotated, cameraOverview, isAiTurn])

  const currentPosition = stairsAnimation?.playerIndex === currentIndex
    ? stairsAnimation.isRising
      ? stairsAnimation.to
      : stairsAnimation.from
    : players[currentIndex]?.position
  const viewRef = useRef(view)
  viewRef.current = view

  // The camera stays put while the player is in the central zone and catches up once they leave it.
  useEffect(() => {
    const stage = stageRef.current
    if (cameraOverview || isAiTurn || !config || !stage || !currentPosition) return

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

    if (!isInsideZone && !warnings.length) centerOn(world)
    // React only to player movement, not to camera changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPosition])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !config || cameraOverview || !warnings.length || !currentPosition) return
    const { gridX, gridY, cellSize } = getFieldGeometry(config, stage.clientWidth, stage.clientHeight)
    const points = [currentPosition, ...warnings.map(w => w.position)]
    revealPoints(points.flatMap(({ x, y }) => [
      { x: gridX + x * cellSize, y: gridY + y * cellSize },
      { x: gridX + (x + 1) * cellSize, y: gridY + (y + 1) * cellSize },
    ]))
  }, [config, currentPosition, warnings, cameraOverview, isRotated, revealPoints, stageRef])

  useEffect(() => {
    if (saved) return
    const controller = new AbortController()

    async function loadConfig() {
      try {
        const field = await fetchJson<FieldConfig>(
          `/api/fields/${encodeURIComponent(fieldId)}`,
          controller.signal,
        )
        setConfig(field)

        dispatch(setFieldSize(field.grid))
        dispatch(setTurnsBeforeCataclysm(turnsBeforeCataclysm))
        try {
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

          const allSpawns: Spawn[] = field.cells.flatMap((cell) =>
            cell.objects
              .filter(
                ({ kind }) =>
                  kind === 'playerSpawn' || kind === 'aiSpawn',
              )
              .map(({ name, kind }) => ({
                name,
                kind,
                position: { x: cell.x, y: cell.y },
              })),
          )
          const strategy = getSpawnStrategy(mode)
          const mapPlayerSpawns = allSpawns.filter(
            ({ kind }) => kind === 'playerSpawn',
          )
          const humanSpawns = mapPlayerSpawns.flatMap((spawn, index) => {
            const name = playerNames[index]
            return name ? [{ ...spawn, name }] : []
          })
          const staticPlacements = field.cells.flatMap((cell) =>
            cell.objects.flatMap((object) =>
              object.kind === 'static'
                ? [{ ...object, position: { x: cell.x, y: cell.y } }]
                : [],
            ),
          )
          const playerDefs = await loadUnique<PlayerApiData>(
            strategy === 'random'
              ? [...humanSpawns, { name: BOARDING_BOT_NAME }]
              : [...allSpawns, ...humanSpawns],
            '/api/characters/players',
          )
          const staticDefs = await loadUnique<StaticApiData>(
            staticPlacements,
            '/api/statics',
          )
          const itemDefs = await loadUnique<ItemData>(
            [
              ...[...staticDefs.values()].flatMap(def => def.cannon ? [{ name: def.cannon.weapon }] : []),
              ...[...playerDefs.values()].flatMap((def) =>
                def.startingInventory.map((name) => ({ name })),
              ),
              ...staticPlacements.flatMap((placement) =>
                (
                  placement.chest?.mode === 'fixed'
                    ? placement.chest.items
                    : placement.chest?.possibleItems ?? []
                ).map((name) => ({ name })),
              ),
            ],
            '/api/items',
          )
          setItemTemplates(itemDefs)

          const installers = [...itemDefs.values()]
            .map((itemData) => createItemFromJSON(itemData))
            .filter(
              (item): item is StaticInstaller =>
                item instanceof StaticInstaller,
            )
          const templates: StaticType[] = ['core', 'water', 'waterHole']
          if (itemDefs.has('hammer')) templates.push('boards', 'box')
          const installerStaticDefs = await loadUnique<StaticApiData>(
            [...templates.map((name) => ({ name })), ...installers.map(({ staticName }) => ({ name: staticName }))],
            '/api/statics',
          )
          const loadedStaticTemplates: Partial<
            Record<StaticType, StaticData>
          > = {}
          for (const name of templates) {
            loadedStaticTemplates[name] = createStaticFromApi(installerStaticDefs.get(name)!).toJSON()
          }
          installers.forEach((installer) => {
            const definition = installerStaticDefs.get(installer.staticName)
            if (!definition) {
              throw new Error(
                `Не знайдено статик "${installer.staticName}" для предмета "${installer.name}".`,
              )
            }

            const data = createStaticFromApi(definition).toJSON()
            if (data.type !== installer.staticType) {
              throw new Error(
                `Тип статика "${data.type}" не відповідає предмету "${installer.name}".`,
              )
            }
            loadedStaticTemplates[installer.staticType] = data
          })
          setStaticTemplates(loadedStaticTemplates)
          const statics = staticPlacements.map(({ name, position, chest, fireLevel, fuseRounds }) => ({
            data: {
              ...createStaticFromApi(staticDefs.get(name)!, chest).toJSON(),
              ...(fireLevel ? { fireLevel } : {}),
              ...(fuseRounds ? { fuseTurnsRemaining: fuseRounds * (humanSpawns.length + botCount) } : {}),
            },
            position,
          }))
          const botSpawns = getBotSpawns(
            strategy,
            field,
            allSpawns,
            statics,
            botCount,
          )
          const spawns = strategy === 'random'
            ? [...humanSpawns, ...botSpawns]
            : [
                ...humanSpawns,
                ...allSpawns.filter(
                  (spawn) =>
                    spawn.kind === 'aiSpawn' && botSpawns.includes(spawn),
                ),
              ]
          dispatch(setStatics({
            statics, ratRun: mode === 'rats', survival: mode === 'survival' ? { frigates } : undefined,
            waterTemplates: {
              water: loadedStaticTemplates.water!,
              waterHole: loadedStaticTemplates.waterHole!,
            },
          }))
          dispatch(
            setPlayers(
              spawns.map(({ name, position, kind }) => {
                const def = playerDefs.get(name)!
                const startingItems = def.startingInventory.map(
                  (itemName) => itemDefs.get(itemName)!,
                )
                const controller = kind === 'aiSpawn' ? 'ai' : 'human'

                return {
                  data: Player.fromApi(
                    controller === 'ai' && name === 'sailor'
                      ? { ...def, displayName: "П'яний матрос" }
                      : def,
                    startingItems,
                    controller === 'ai' ? 1 : undefined,
                  ).toJSON(),
                  position,
                  spawnPosition: { ...position },
                  controller,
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
  }, [saved, dispatch, mode, fieldId, botCount, playerNames, turnsBeforeCataclysm, frigates])

  if (error) {
    return <p className="game-error" role="alert">{error}</p>
  }

  return (
    <>
      <div
        ref={stageRef}
        className={`game-stage${isDragging ? ' is-dragging' : ''}${isRotated ? ' is-rotated' : ''}`}
        {...handlers}
        onPointerDown={(event) => {
          if (overview) return
          const isPrimaryPress = event.isPrimary && event.button === 0
          const { clientX, clientY } = event
          tapRef.current = isPrimaryPress
            ? { x: event.clientX, y: event.clientY }
            : null
          clearLongPress()
          longPressTriggeredRef.current = false
          handlers.onPointerDown(event)
          if (isPrimaryPress) {
            longPressTimerRef.current = window.setTimeout(() => {
              longPressTriggeredRef.current = true
              longPressTimerRef.current = null
              handleLongPress(clientX, clientY)
            }, LONG_PRESS_MS)
          }
        }}
        onPointerMove={(event) => {
          const tap = tapRef.current
          if (
            tap &&
            Math.hypot(event.clientX - tap.x, event.clientY - tap.y) >=
              TAP_DISTANCE
          ) {
            tapRef.current = null
            clearLongPress()
          }
          handlers.onPointerMove(event)
        }}
        onPointerUp={(event) => {
          const tap = tapRef.current
          const wasLongPress = longPressTriggeredRef.current
          tapRef.current = null
          longPressTriggeredRef.current = false
          clearLongPress()
          handlers.onPointerUp(event)
          if (
            !wasLongPress &&
            tap &&
            Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < TAP_DISTANCE
          ) {
            handleTap(event.clientX, event.clientY)
          }
        }}
        onPointerCancel={(event) => {
          tapRef.current = null
          longPressTriggeredRef.current = false
          clearLongPress()
          handlers.onPointerCancel(event)
        }}
      >
        {config ? (
          <div className="game-world">
            <GameCanvas config={config} view={view} />
            <SpriteLayer
              config={config}
              sprites={worldSprites}
              view={view}
              isRotated={isRotated}
              className="statics-canvas"
              label="Ігрові об’єкти"
            />
            <EffectLayer
              config={config}
              view={view}
              effect={effect}
              isRotated={isRotated}
            />
            {floodEffect && (
              <EffectLayer config={config} view={view} effect={floodEffect} isRotated={isRotated} />
            )}
            {fireStep && (
              <EffectLayer
                config={config}
                view={view}
                effect={fireStep}
                isRotated={isRotated}
              />
            )}
          </div>
        ) : (
          <p className="game-error" role="status">Завантаження ігрового поля…</p>
        )}
      </div>
      {caption && <div className="game-event-caption" role="status">{caption}</div>}
      {config && slots.length > 0 && !overview && (
        <button
          type="button"
          className={online ? 'game-bot-count pvp-bar' : 'game-bot-count'}
          aria-haspopup="dialog"
          aria-label={`Статистика гри. Ворожа команда: ${enemyCount}. ${online ? online.turnLabel : game.stolenChests != null
            ? 'Винесено скринь: ' + game.stolenChests + ' з ' + CHEST_LIMIT
            : 'Справних електростанцій: ' + workingStations}. Хід: ${game.turnNumber}${game.survival ? '. Пробоїн: ' + holeCount : ''}`}
          onClick={() => setShowStats(true)}
        >
          <img
            src="/assets/Modes/Icons/playersToLive.png"
            alt=""
            draggable={false}
          />
          <span>{enemyCount}</span>
          {game.stolenChests != null && (
            <>
              <img src="/assets/Modes/Icons/amountRatsNests.png" alt="Гнізд" />
              <span>{staticSlots.filter(s => s.data.type === 'ratsNest' && s.data.currentHp).length}</span>
              <img src="/assets/Modes/Icons/runRats.png" alt="Винесено скринь" />
              <span>{game.stolenChests}/{CHEST_LIMIT}</span>
            </>
          )}
          {!online && game.initialStationCount > 0 && (
            <>
              <img src="/assets/Modes/Icons/amountPowerStations.png" alt="Електростанції" draggable={false} />
              <span>{workingStations}/{game.initialStationCount}</span>
            </>
          )}
          {game.survival && <>
            <img src="/assets/Modes/Icons/amountWaterHoles.png" alt="Пробоїн" />
            <span>{holeCount}</span>
          </>}
          <span className="game-turn-count">Хід {game.turnNumber}</span>
          {online?.turnInfo}
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
            <path d="M1 9h4v8H1zm6-8h4v16H7zm6 4h4v12h-4z" />
          </svg>
        </button>
      )}
      {mode === 'training' && config && slots.length > 0 && !result && (
        <TrainingGuide game={game} />
      )}
      {statsOpen && (
        <GameStatistics
          training={mode === 'training'}
          game={game}
          items={itemTemplates}
          result={result}
          onMenu={onMenu}
          onClose={() => {
            setShowStats(false)
            if (result) {
              setReviewingMap(true)
              setMapInspection(null)
            }
          }}
        />
      )}
      {config && (
        <button
          type="button"
          className={online ? 'game-rotate pvp-rotate' : 'game-rotate'}
          aria-label={isRotated ? 'Повернути карту назад' : 'Повернути карту'}
          aria-pressed={isRotated}
          onClick={() => setIsRotated((current) => !current)}
        >
          <span aria-hidden="true">↻</span>
        </button>
      )}
      {config && player && canAct && !overview && !statsOpen && !stompTarget && (
        <ControlPad
          onCenterPlayer={centerOnPlayer}
          movePoints={`${player.currentMovePoints}/${player.maxMovePoints}`}
          isRotated={isRotated}
          onShoot={fireAt}
          onInstallStatic={installStaticAt}
          onMapTeleport={teleportWithMap}
        />
      )}
      {!result && player && currentPlayerSlot && (
        <PlayerStatus
          displayName={player.displayName}
          bodyPartHp={player.bodyPartHp}
          lives={player.lives}
          onOpen={() =>
            setMapInspection({
              kind: 'player',
              data: currentPlayerSlot.data,
              position: currentPlayerSlot.position,
            })
          }
        />
      )}
      <MapInfo
        info={mapInspection}
        itemTemplates={itemTemplates}
        onClose={() => setMapInspection(null)}
      />
      {canAct && healingItem && player && (
        <HealTargetDialog
          bodyPartHp={player.bodyPartHp}
          onSelect={(bodyPart) => dispatch(useHealingItem(bodyPart))}
          onClose={() => dispatch(selectItem(null))}
        />
      )}
      {stompTarget && canAct && (
        <Dialog className="stomp-dialog" backdropClassName="stomp-backdrop"
          labelledBy="stomp-title" describedBy="stomp-risk" closeLabel="Скасувати"
          onClose={() => setStompTarget(null)}>
          <h2 id="stomp-title">Розтоптати гніздо?</h2>
          <p>Один добрий удар чоботом — і від гнізда лишиться труха. Але щури встигнуть вчепитися в ногу!</p>
          <p id="stomp-risk">Ви витратите всі очки руху, що залишилися ({player?.currentMovePoints}), і отримаєте 1 шкоди по ногах. Це може коштувати вам життя.</p>
          <button type="button" onClick={() => setStompTarget(null)}>Відступити</button>
          <button type="button" onClick={() => {
            dispatch(stompNest(stompTarget))
            setStompTarget(null)
          }}>Розтоптати</button>
        </Dialog>
      )}
      {config && player && canAct && !overview && !statsOpen && !stompTarget && <ItemWheel />}
      <MessageLayer />
      {playerError && <p className="game-error" role="alert">{playerError}</p>}
    </>
  )
}
