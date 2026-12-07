'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import type { Point } from '../../shared/types'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
import type { ItemData } from '../../model/Items/Item/types'
import HealingItem from '../../model/Items/HealingItem/HealingItem'
import StaticInstaller from '../../model/Items/StaticInstaller/StaticInstaller'
import Player from '../../model/Characters/Player/Player'
import {
  getItemBlockReason,
  getShotTargets,
  getStaticInstallerPlacementTargets,
  selectItem,
} from '../../store/gameSlice/gameSlice'
import { showMessage } from '../../lib/messages/messages'
import type { AppDispatch, RootState } from '../../store/store'
import type { ItemSlotLayout } from './types'
import ItemInfo from '../ItemInfo/ItemInfo'
import './ItemWheel.css'

const MAX_SLOTS = 4
const FIRST_ANGLE = 10
const ANGLE_STEP = 32
const COMPACT_QUERY = '(max-height: 520px), (max-width: 640px)'
const ITEM_LONG_PRESS_MS = 450
const ITEM_MOVE_THRESHOLD = 8

const BLOCK_MESSAGES = {
  noCharges: 'Немає зарядів',
  noPoints: 'Недостатньо очок дій',
  dead: 'Персонаж вибув з гри',
}

// Slots lie on an arc around the wheel center; the angle is counted from the left axis upwards.
function getSlotLayout(index: number, isActive: boolean): ItemSlotLayout {
  const angle = ((FIRST_ANGLE + index * ANGLE_STEP) * Math.PI) / 180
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
  const items = (inventory ?? []).slice(0, MAX_SLOTS)
  const activeItem = activeIndex === null ? undefined : items[activeIndex]
  const [isOpen, setIsOpen] = useState(true)
  const [infoItem, setInfoItem] = useState<ItemData | null>(null)
  const holdTimerRef = useRef<number | null>(null)
  const holdOriginRef = useRef<Point | null>(null)
  const longPressTriggeredRef = useRef(false)

  // Start collapsed on small screens to leave room for the field.
  useEffect(() => {
    if (window.matchMedia(COMPACT_QUERY).matches) setIsOpen(false)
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
      if (item instanceof HealingItem) {
        if (!Player.fromJSON(slot.data).woundedBodyParts.length) {
          showMessage('Немає поранень для лікування', { type: 'error' })
          return
        }
        dispatch(selectItem(index))
        return
      }
      if (item instanceof StaticInstaller) {
        if (!getStaticInstallerPlacementTargets(state, index).length) {
          showMessage('Немає місць для встановлення об’єкта', {
            type: 'error',
          })
          return
        }
        dispatch(selectItem(index))
        return
      }

      if (!getShotTargets(state, index).length) {
        showMessage('Немає цілей', { type: 'error' })
        return
      }
      dispatch(selectItem(index))
    },
    [dispatch, store],
  )

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === 'Escape') {
        dispatch(selectItem(null))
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
            onClick={() => dispatch(selectItem(null))}
          />
          {items.map((item, index) => {
            const isActive = index === activeIndex
            const isDimmed = activeIndex !== null && !isActive

            return (
              <button
                key={`${item.name}-${index}`}
                type="button"
                className={`item-slot${isActive ? ' is-active' : ''}${
                  isDimmed ? ' is-dimmed' : ''
                }`}
                style={{
                  ...getSlotLayout(index, isActive),
                  backgroundImage: `url(${item.image})`,
                }}
                aria-label={item.displayName}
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
                <span className="item-charges">
                  {item.currentCharges ?? item.stats.maxCharges}
                </span>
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
            if (activeItem && !isOpen) dispatch(selectItem(null))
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
      <ItemInfo item={infoItem} onClose={() => setInfoItem(null)} />
    </>
  )
}
