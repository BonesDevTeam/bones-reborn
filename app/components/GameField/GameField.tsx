'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import HealingItem from '../../model/Items/HealingItem/HealingItem'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import MapTeleport from '../../model/Items/MapTeleport/MapTeleport'
import FloorMop from '../../model/Items/FloorMop/FloorMop'
import RocketLauncher from '../../model/Items/RocketLauncher/RocketLauncher'
import Player from '../../model/Characters/Player/Player'
import {
  createStaticFromJSON,
} from '../../model/Statics/StaticObject/createStatic'
import {
  getChestBlockReason,
  getMoveCost,
  getMapTeleportTargets,
  getShotTargets,
  getStaticInstallerPlacementTargets,
} from '../../store/gameSlice/gameSlice'
import { issue } from '../../store/store'
import type { Transition } from '../../game-engine/types'
import type { AppDispatch, RootState } from '../../store/store'
import type { Point } from '../../shared/types'
import type { ShotTarget } from '../../store/gameSlice/gameSlice'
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
import RatsNest from '../../model/Statics/RatsNest/RatsNest'
import PowerStation from '../../model/Statics/PowerStation/PowerStation'
import type { MapInspection } from '../MapInfo/types'
import PlayerStatus from '../PlayerStatus/PlayerStatus'
import SpriteLayer from '../SpriteLayer/SpriteLayer'
import type { Sprite } from '../SpriteLayer/types'
import getFieldGeometry from '../../lib/fieldGeometry/fieldGeometry'
import useCanvasViewport from '../../hooks/useCanvasViewport/useCanvasViewport'
import { type SavedGame } from '../../lib/savedGame'
import './GameField.css'

const FOLLOW_MARGIN = 0.25
const TAP_DISTANCE = 6
const LONG_PRESS_MS = 450
const STAIRS_ANIMATION_PHASE_MS = 350
interface StairsAnimationState {
  id: number
  playerIndex: number
  from: Point
  to: Point
  startedAt: number
  isRising: boolean
}

export default function GameField({
  online,
  saved,
  mode,
  effect = null,
  stairs,
  onPause,
  onMenu,
}: {
  mode: string
  onMenu: () => void
  saved: SavedGame
  effect?: ShotEffect | null
  stairs?: Transition['stairs']
  onPause?: (paused: boolean) => void
  online?: {
    turnInfo: React.ReactNode
    turnLabel: string
  }
}) {
  const config = saved.config
  const dispatch = useDispatch<AppDispatch>()
  const store = useStore<RootState>()
  const slots = useSelector((state: RootState) => state.game.players)
  const glide = useSelector((state: RootState) => state.glide)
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
  const player = players[currentIndex]?.player ?? null
  const currentPlayerSlot = game.players[currentIndex]
  const isAiTurn = currentPlayerSlot?.controller === 'ai'
  const result = getGameResult(game)
  const workingStations = online ? 0 : PowerStation.countWorking(game.statics)
  const holeCount = game.survival ? game.statics.filter(s => s.data.type === 'waterHole').length : 0
  const canAct = !result && !isAiTurn && !game.flood && !effect && !game.isBusy &&
    (game.pvpSeat === undefined || game.pvpSeat === currentIndex)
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
  const itemTemplates = useMemo(() => new Map(saved.items), [saved.items])
  const [stairsAnimation, setStairsAnimation] =
    useState<StairsAnimationState | null>(null)
  const stairsAnimationIdRef = useRef(0)
  useEffect(() => {
    if (stairs) setStairsAnimation({
      ...stairs, id: ++stairsAnimationIdRef.current, startedAt: performance.now(), isRising: false,
    })
  }, [stairs])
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
          slot.data.type === 'doubloonGenerator'
          ? canAct && game.activeItemIndex === null && !getChestBlockReason(game, slot.position)
          :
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
        glide: glide?.actor === index ? glide : undefined,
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
  }, [slots, players, currentIndex, game, stairsAnimation, glide, dispatch, canAct, result])
  const worldSprites = useMemo(
    () => [...staticSprites, ...otherPlayerSprites, ...currentPlayerSprites],
    [staticSprites, otherPlayerSprites, currentPlayerSprites],
  )
  const floodInProgress = !!game.flood || !!effect?.flood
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
  const tapRef = useRef<Point | null>(null)
  const longPressTimerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)
  const [mapInspection, setMapInspection] = useState<MapInspection | null>(null)
  const [stompTarget, setStompTarget] = useState<Point | null>(null)
  const [showStats, setShowStats] = useState(false)
  const [reviewingMap, setReviewingMap] = useState(false)
  const statsOpen = showStats || (!!result && !game.isBusy && !effect && !reviewingMap)
  useEffect(() => { onPause?.(statsOpen) }, [statsOpen, onPause])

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
        installStaticAt(cell)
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
        (candidate.data.type === 'chest' || candidate.data.type === 'doubloonGenerator') &&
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
    if (chest.data.type === 'doubloonGenerator') {
      dispatch(issue({ op: 'chest', x: cell.x, y: cell.y }))
      return
    }
    const name = chest.data.chest?.remainingItems[0]
    const item = name ? itemTemplates.get(name) : undefined
    if (!item) {
      showMessage('Не вдалося завантажити предмет зі скрині', { type: 'error' })
      return
    }
    const inventoryBefore = state.players[currentIndex].data.inventory.length
    dispatch(issue({ op: 'chest', x: cell.x, y: cell.y }))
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

  const installStaticAt = (position: Point) => {
    if (canAct) dispatch(issue({ op: 'install', ...position }))
  }
  const fireAt = (target: ShotTarget) => {
    if (canAct) dispatch(issue({ op: 'shoot', ...target.position }))
  }
  const gameRef = useRef(game)
  gameRef.current = game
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

  const teleportWithMap = (target: Point) => {
    const state = store.getState().game
    const slot = state.players[state.currentPlayerIndex]
    if (
      !slot ||
      !getMapTeleportTargets(state).some(
        (position) => position.x === target.x && position.y === target.y,
      )
    ) return

    dispatch(issue({
      op: 'teleport',
      x: (target.x - slot.position.x) / 3,
      y: (target.y - slot.position.y) / 3,
    }))
  }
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
          <span className="game-turn-count">Хід {game.turnNumber}{game.treasure && '/' + game.treasure.limit}</span>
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
          lives={player.unlimitedLives ? '∞' : player.lives}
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
          onSelect={(bodyPart) => dispatch(issue({ op: 'heal', part: bodyPart }))}
          onClose={() => dispatch(issue({ op: 'select', index: null }))}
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
            dispatch(issue({ op: 'stomp', ...stompTarget }))
            setStompTarget(null)
          }}>Розтоптати</button>
        </Dialog>
      )}
      {config && player && canAct && !overview && !statsOpen && !stompTarget && <ItemWheel />}
      <MessageLayer />
    </>
  )
}
