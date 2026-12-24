'use client'

import { issue } from '../../store/store'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import type { Point } from '../../shared/types'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import type { ItemData } from '../../model/Items/Item/types'
import HealingItem from '../../model/Items/HealingItem/HealingItem'
import MovementRestorer from '../../model/Items/MovementRestorer/MovementRestorer'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import MapTeleport from '../../model/Items/MapTeleport/MapTeleport'
import Armor from '../../model/Items/Armor/Armor'
import Player, { MAX_INVENTORY_SLOTS } from '../../model/Characters/Player/Player'
import {
  getItemBlockReason,
  getShotTargets,
  getMapTeleportTargets,
  getStaticInstallerPlacementTargets,
  canDiscardItem,
  DISCARD_COST,
} from '../../store/gameSlice/gameSlice'
import { showMessage } from '../../lib/messages/messages'
import type { AppDispatch, RootState } from '../../store/store'
import type { ItemSlotLayout } from './types'
import ItemInfo from '../ItemInfo/ItemInfo'
import './ItemWheel.css'

const COMPACT_QUERY = '(max-height: 520px), (max-width: 640px)'
const ITEM_LONG_PRESS_MS = 450
const ITEM_MOVE_THRESHOLD = 8
const SLOT_ANGLES = {
  default: { first: -12.14, step: 31.31 },
  compact: { first: -19.01, step: 34.54 },
}

const BLOCK_MESSAGES = {
  noCharges: 'Немає зарядів',
  noPoints: 'Недостатньо очок дій',
  dead: 'Персонаж вибув з гри',
}

// Slots lie on an arc around the wheel center; the angle is counted from the left axis upwards.
function getSlotLayout(
  index: number,
  isActive: boolean,
  isCompact: boolean,
): ItemSlotLayout {
  const { first, step } = isCompact ? SLOT_ANGLES.compact : SLOT_ANGLES.default
  const angle = ((first + index * step) * Math.PI) / 180
  const radiusFactor = isActive ? 0.8 : 1
  return {
    right: `calc(var(--wheel-center-x) + var(--wheel-radius) * ${(Math.cos(angle) * radiusFactor).toFixed(4)} - var(--slot-size) / 2)`,
    bottom: `calc(var(--wheel-center-y) + var(--wheel-radius) * ${(Math.sin(angle) * radiusFactor).toFixed(4)} - var(--slot-size) / 2)`,
  }
}

export default function ItemWheel() {
  const dispatch = useDispatch<AppDispatch>()
  const store = useStore<RootState>()
  const inventory = useSelector(
    (state: RootState) =>
      state.game.players[state.game.currentPlayerIndex]?.data.inventory,
  )
  const activeIndex = useSelector(
    (state: RootState) => state.game.activeItemIndex,
  )
  const items = (inventory ?? []).slice(0, MAX_INVENTORY_SLOTS)
  const activeItem = activeIndex === null ? undefined : items[activeIndex]
  const [isOpen, setIsOpen] = useState(true)
  const [isCompact, setIsCompact] = useState(false)
  const [infoItem, setInfoItem] = useState<ItemData | null>(null)
  const infoIndex = infoItem ? items.indexOf(infoItem) : -1
  const canDiscard = useSelector((state: RootState) =>
    infoIndex >= 0 && canDiscardItem(state.game, infoIndex))
  const holdTimerRef = useRef<number | null>(null)
  const holdOriginRef = useRef<Point | null>(null)
  const longPressTriggeredRef = useRef(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia(COMPACT_QUERY)
    const updateLayout = () => {
      setIsCompact(mediaQuery.matches)
      if (mediaQuery.matches) setIsOpen(false)
    }

    updateLayout()
    mediaQuery.addEventListener('change', updateLayout)
    return () => mediaQuery.removeEventListener('change', updateLayout)
  }, [])

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const startItemHold = (
    event: ReactPointerEvent<HTMLButtonElement>,
    item: ItemData,
  ) => {
    clearHoldTimer()
    longPressTriggeredRef.current = false
    if (!event.isPrimary || event.button !== 0) return

    holdOriginRef.current = { x: event.clientX, y: event.clientY }
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      holdOriginRef.current = null
      longPressTriggeredRef.current = true
      setInfoItem(item)
    }, ITEM_LONG_PRESS_MS)
  }

  const cancelItemHold = () => {
    const wasPending = holdTimerRef.current !== null
    clearHoldTimer()
    holdOriginRef.current = null
    if (wasPending) longPressTriggeredRef.current = false
  }

  const finishItemHold = () => {
    clearHoldTimer()
    holdOriginRef.current = null
  }

  useEffect(
    () => () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current)
      }
    },
    [],
  )

  const trySelect = useCallback(
    (index: number) => {
      const state = store.getState().game
      if (state.isBusy) return
      const reason = getItemBlockReason(state, index)
      if (reason) {
        showMessage(BLOCK_MESSAGES[reason], { type: 'error' })
        return
      }
      const slot = state.players[state.currentPlayerIndex]
      const itemData = slot?.data.inventory[index]
      if (!slot || !itemData) return
      const item = createItemFromJSON(itemData)
      const selectAndCollapse = () => {
        dispatch(issue({ op: 'select', index: index }))
        if (state.pvpSeat !== undefined || store.getState().game.activeItemIndex === index) {
          setIsOpen(false)
        }
      }

      if (item instanceof MovementRestorer) {
        const player = Player.fromJSON(slot.data)
        if (player.currentMovePoints >= player.maxMovePoints) {
          showMessage('Очки руху вже відновлені', { type: 'error' })
          return
        }
        dispatch(issue({ op: 'restore', index: index }))
        if (state.pvpSeat !== undefined || store.getState().game.isBusy) setIsOpen(false)
        return
      }
      if (item instanceof Armor) {
        const duplicateArmor = slot.data.armor?.some(
          (equippedArmor) =>
            equippedArmor.name === item.name &&
            item.bodyParts.some((part) =>
              equippedArmor.bodyParts.includes(part),
            ),
        )
        if (duplicateArmor) {
          showMessage('Така броня вже одягнена на цю частину тіла', {
            type: 'error',
          })
          return
        }
        dispatch(issue({ op: 'equip', index: index }))
        if (
          state.pvpSeat !== undefined ||
          store.getState().game.players[state.currentPlayerIndex]?.data.inventory
            .length ===
          slot.data.inventory.length - 1
        ) {
          setIsOpen(false)
        }
        return
      }
      if (item instanceof HealingItem) {
        if (!Player.fromJSON(slot.data).woundedBodyParts.length) {
          showMessage('Немає поранень для лікування', { type: 'error' })
          return
        }
        selectAndCollapse()
        return
      }
      if (item instanceof StaticInstaller) {
        if (!getStaticInstallerPlacementTargets(state, index).length) {
          showMessage('Немає місць для встановлення об’єкта', {
            type: 'error',
          })
          return
        }
        selectAndCollapse()
        return
      }
      if (item instanceof MapTeleport) {
        if (!getMapTeleportTargets(state, index).length) {
          showMessage('Немає вільних точок приземлення для мапи', {
            type: 'error',
          })
          return
        }
        selectAndCollapse()
        return
      }
      if (!getShotTargets(state, index).length) {
        showMessage('Немає цілей', { type: 'error' })
        return
      }
      selectAndCollapse()
    },
    [dispatch, store],
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === 'Escape') {
        dispatch(issue({ op: 'select', index: null }))
        return
      }

      const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)
      if (match) trySelect(Number(match[1]) - 1)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dispatch, trySelect])

  return (
    <>
      <div
        className={`item-wheel${isOpen ? '' : ' is-collapsed'}`}
        role="group"
        aria-label="Предмети"
      >
        <div className="item-wheel-body" aria-hidden={!isOpen}>
          <div className="item-wheel-disc" />
          <button
            type="button"
            className={`item-cancel${activeIndex === null ? '' : ' is-open'}`}
            aria-label="Скасувати вибір предмета"
            onClick={() => dispatch(issue({ op: 'select', index: null }))}
          />
          {items.map((item, index) => {
            const isActive = index === activeIndex
            const isDimmed = activeIndex !== null && !isActive
            const chargesPerTurn =
              item.currentCharges ?? item.stats.maxCharges
            const chargesPerGame = item.chargesPerGame

            return (
              <button
                key={`${item.name}-${index}`}
                type="button"
                className={`item-slot${isActive ? ' is-active' : ''}${
                  isDimmed ? ' is-dimmed' : ''
                }`}
                style={{
                  ...getSlotLayout(index, isActive, isCompact),
                  backgroundImage: `url(${item.image})`,
                }}
                aria-label={`${item.displayName}; заряди на хід: ${chargesPerTurn}${
                  chargesPerGame === undefined
                    ? ''
                    : `; заряди на гру: ${chargesPerGame}`
                }`}
                aria-pressed={isActive}
                onContextMenu={(event) => event.preventDefault()}
                onPointerDown={(event) => startItemHold(event, item)}
                onPointerMove={(event) => {
                  const origin = holdOriginRef.current
                  if (
                    origin &&
                    Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >=
                      ITEM_MOVE_THRESHOLD
                  ) {
                    cancelItemHold()
                  }
                }}
                onPointerUp={finishItemHold}
                onPointerLeave={cancelItemHold}
                onPointerCancel={cancelItemHold}
                onClick={() => {
                  if (longPressTriggeredRef.current) {
                    longPressTriggeredRef.current = false
                    return
                  }
                  trySelect(index)
                }}
              >
                <span className="item-charges item-charges-per-turn">
                  {chargesPerTurn}
                </span>
                {chargesPerGame !== undefined && (
                  <span className="item-charges item-charges-per-game">
                    {chargesPerGame}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className={`item-toggle${activeItem && !isOpen ? ' has-item' : ''}`}
          style={
            activeItem && !isOpen
              ? { backgroundImage: `url(${activeItem.image})` }
              : undefined
          }
          aria-label={isOpen ? 'Сховати предмети' : 'Показати предмети'}
          aria-expanded={isOpen}
          onClick={() => {
            if (activeItem && !isOpen) dispatch(issue({ op: 'select', index: null }))
            else setIsOpen((value) => !value)
          }}
        >
          {!(activeItem && !isOpen) && (
            <img
              className="item-toggle-icon"
              src="/assets/UI/Icons/Params/bag.png"
              alt=""
              draggable={false}
            />
          )}
        </button>
      </div>
      <ItemInfo
        item={infoIndex >= 0 ? infoItem : null}
        onClose={() => setInfoItem(null)}
        discard={{
          cost: DISCARD_COST,
          disabled: !canDiscard,
          onClick: () => {
            const game = store.getState().game
            if (game.players[game.currentPlayerIndex]?.data.inventory[infoIndex] !== infoItem) return
            dispatch(issue({ op: 'discard', index: infoIndex }))
            setInfoItem(null)
          },
        }}
      />
    </>
  )
}
