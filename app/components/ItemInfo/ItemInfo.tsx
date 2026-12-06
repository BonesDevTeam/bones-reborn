'use client'

import { useEffect } from 'react'
import type { BodyPart } from '../../model/Characters/Player/types'
import type { ItemInfoProps } from './types'
import './ItemInfo.css'

const BODY_PARTS: Record<BodyPart, { label: string; image: string }> = {
  head: { label: 'Голова', image: '/assets/UI/Icons/Params/head.png' },
  body: { label: 'Тулуб', image: '/assets/UI/Icons/Params/body.png' },
  arms: { label: 'Руки', image: '/assets/UI/Icons/Params/arms.png' },
  legs: { label: 'Ноги', image: '/assets/UI/Icons/Params/legs.png' },
}

const CELL_ICON = '/assets/UI/Icons/Units/cell.png'
const ACTION_POINTS_ICON = '/assets/UI/Icons/Units/mp.png'

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export default function ItemInfo({ item, onClose }: ItemInfoProps) {
  useEffect(() => {
    if (!item) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [item, onClose])

  if (!item) return null

  const stats = item.stats
  const accurateDistance = stats?.accurateDistance
  const missesPerCell = stats?.missesPerCell
  const bodyPartEntries = (Object.keys(BODY_PARTS) as BodyPart[]).flatMap(
    (part) => {
      const weight = stats?.bodyPartWeights?.[part]
      return isNonNegativeNumber(weight) ? [[part, weight] as const] : []
    },
  )
  const totalHitWeight = bodyPartEntries.reduce(
    (total, [, weight]) => total + weight,
    0,
  )
  const hasBodyPartChances = totalHitWeight > 0
  const hasMissChance =
    hasBodyPartChances &&
    isNonNegativeNumber(accurateDistance) &&
    isNonNegativeNumber(missesPerCell)
  const missWeight = isNonNegativeNumber(missesPerCell) ? missesPerCell : 0
  const missChanceAtFirstInaccurateDistance =
    hasMissChance && totalHitWeight + missWeight > 0
      ? (missWeight / (totalHitWeight + missWeight)) * 100
      : 0
  const hasDamageRange =
    isNumber(stats?.minDamage) && isNumber(stats?.maxDamage)
  const hasDisplayedStats =
    isNonNegativeNumber(stats?.radius) ||
    isNumber(stats?.minDamage) ||
    isNumber(stats?.maxDamage) ||
    isNonNegativeNumber(stats?.playerDamage) ||
    isNonNegativeNumber(stats?.useCost) ||
    isNonNegativeNumber(item.currentCharges) ||
    isNonNegativeNumber(stats?.maxCharges) ||
    isNonNegativeNumber(stats?.accurateDistance) ||
    hasBodyPartChances ||
    hasMissChance

  return (
    <div
      className="item-info-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="item-info-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-info-title"
      >
        <button
          type="button"
          className="item-info-close"
          aria-label="Закрити інформацію про предмет"
          onClick={onClose}
        >
          ×
        </button>
        <header className="item-info-header">
          <img src={item.image} alt="" draggable={false} />
          <h2 id="item-info-title">{item.displayName}</h2>
        </header>
        {item.description?.trim() && (
          <details className="item-info-description">
            <summary>Опис</summary>
            <div className="item-info-description-content">
              <img src={item.image} alt="" draggable={false} />
              <p>{item.description}</p>
            </div>
          </details>
        )}
        <dl className="item-info-stats">
          {isNonNegativeNumber(stats?.radius) && (
            <div>
              <dt>Радіус дії</dt>
              <dd>
                {stats?.radius}
                <img src={CELL_ICON} alt="клітин" />
              </dd>
            </div>
          )}
          {hasDamageRange && (
            <div>
              <dt>Шкода об'єктам</dt>
              <dd>{stats?.minDamage}–{stats?.maxDamage}</dd>
            </div>
          )}
          {isNumber(stats?.minDamage) && !hasDamageRange && (
            <div><dt>Мін. шкода об'єктам</dt><dd>{stats?.minDamage}</dd></div>
          )}
          {isNumber(stats?.maxDamage) && !hasDamageRange && (
            <div><dt>Макс. шкода об'єктам</dt><dd>{stats?.maxDamage}</dd></div>
          )}
          {isNonNegativeNumber(stats?.playerDamage) && (
            <div><dt>Шкода персонажам</dt><dd>{stats?.playerDamage} HP</dd></div>
          )}
          {isNonNegativeNumber(stats?.useCost) && (
            <div>
              <dt>Базова ціна використання</dt>
              <dd>
                {stats?.useCost}
                <img src={ACTION_POINTS_ICON} alt="очок дії" />
              </dd>
            </div>
          )}
          {(isNonNegativeNumber(item.currentCharges) ||
            isNonNegativeNumber(stats?.maxCharges)) && (
            <div>
              <dt>Заряди</dt>
              <dd>
                {isNonNegativeNumber(item.currentCharges) &&
                isNonNegativeNumber(stats?.maxCharges)
                  ? `${item.currentCharges}/${stats?.maxCharges}`
                  : item.currentCharges ?? stats?.maxCharges}
              </dd>
            </div>
          )}
          {isNonNegativeNumber(stats?.accurateDistance) && (
            <div>
              <dt>Точна дальність</dt>
              <dd>
                {stats?.accurateDistance}
                <img src={CELL_ICON} alt="клітин" />
              </dd>
            </div>
          )}
        </dl>
        {(hasBodyPartChances || hasMissChance) && (
          <details className="item-info-accuracy">
            <summary>Ймовірність влучання</summary>
            <div className="item-info-accuracy-content">
              {hasBodyPartChances && (
                <ul>
                  {bodyPartEntries.map(([part, weight]) => (
                    <li key={part}>
                      <span className="item-info-body-part">
                        <img
                          src={BODY_PARTS[part].image}
                          alt={BODY_PARTS[part].label}
                        />
                      </span>
                      <span>{Math.round((weight / totalHitWeight) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              )}
              {hasMissChance && (
                <p>
                  Промах при неточному пострілі:{' '}
                  {Math.round(missChanceAtFirstInaccurateDistance)}%
                </p>
              )}
            </div>
          </details>
        )}
        {!hasDisplayedStats && (
          <p className="item-info-empty">Додаткових характеристик немає.</p>
        )}
      </section>
    </div>
  )
}
