'use client'

import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  getItemBlockReason,
  getShotTargets,
  selectItem,
} from '../../store/gameSlice/gameSlice'
import { showMessage } from '../../lib/messages/messages'
import type { AppDispatch, RootState } from '../../store/store'
import type { ItemSlotLayout } from './types'
import './ItemWheel.css'

const MAX_SLOTS = 4
const FIRST_ANGLE = 10
const ANGLE_STEP = 25
const COMPACT_QUERY = '(max-height: 520px), (max-width: 640px)'

const BLOCK_MESSAGES = {
  noCharges: 'Немає зарядів',
  noPoints: 'Недостатньо очок дій',
}

// Slots lie on an arc around the wheel center; the angle is counted from the left axis upwards.
function getSlotLayout(index: number): ItemSlotLayout {
  const angle = ((FIRST_ANGLE + index * ANGLE_STEP) * Math.PI) / 180
  return {
    right: `calc(var(--wheel-center-x) + var(--wheel-radius) * ${Math.cos(angle).toFixed(4)} - var(--slot-size) / 2)`,
    bottom: `calc(var(--wheel-center-y) + var(--wheel-radius) * ${Math.sin(angle).toFixed(4)} - var(--slot-size) / 2)`,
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

  // Start collapsed on small screens to leave room for the field.
  useEffect(() => {
    if (window.matchMedia(COMPACT_QUERY).matches) setIsOpen(false)
  }, [])

  const trySelect = useCallback(
    (index: number) => {
      const state = store.getState().game
      if (state.isBusy) return
      const reason = getItemBlockReason(state, index)
      if (reason) {
        showMessage(BLOCK_MESSAGES[reason], { type: 'error' })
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
                ...getSlotLayout(index),
                backgroundImage: `url(${item.image})`,
              }}
              aria-label={item.displayName}
              aria-pressed={isActive}
              onClick={() => trySelect(index)}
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
  )
}
