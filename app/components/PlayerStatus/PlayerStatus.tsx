'use client'

import { useEffect, useState } from 'react'
import type { BodyPartHp } from '../../model/Player/types'
import type { PlayerStatusProps } from './types'
import './PlayerStatus.css'

type WoundPosition =
  | 'arm-left'
  | 'arm-right'
  | 'body-left'
  | 'body-right'
  | 'leg-left'
  | 'leg-right'

function getWoundPositions(hp: BodyPartHp): WoundPosition[] {
  return [
    ...(['arm-left', 'arm-right'] as const).slice(0, 2 - hp.arms),
    ...(['body-left', 'body-right'] as const).slice(
      0,
      Math.min(2, 3 - hp.body),
    ),
    ...(['leg-left', 'leg-right'] as const).slice(0, 2 - hp.legs),
  ]
}

export function HealthFigure({
  bodyPartHp,
  size,
}: {
  bodyPartHp: BodyPartHp
  size: 'small' | 'large'
}) {
  return (
    <div className={`health-figure health-figure-${size}`}>
      <img
        className="health-figure-person"
        src="/assets/DamageSheet/Person.png"
        alt=""
        draggable={false}
      />
      {getWoundPositions(bodyPartHp).map((position, index) => (
        <img
          key={`${position}-${index}`}
          className={`health-figure-wound is-${position}`}
          src="/assets/DamageSheet/wound.png"
          alt=""
          draggable={false}
        />
      ))}
    </div>
  )
}

export default function PlayerStatus({
  displayName,
  bodyPartHp,
  lives,
  position,
}: PlayerStatusProps) {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  return (
    <>
      <button
        type="button"
        className="player-status-trigger"
        aria-label={`Стан персонажа: ${displayName}, життів: ${lives}`}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        <HealthFigure bodyPartHp={bodyPartHp} size="small" />
      </button>
      {isOpen && (
        <div
          className="player-status-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false)
          }}
        >
          <section
            className="player-status-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-status-title"
          >
            <button
              type="button"
              className="player-status-close"
              aria-label="Закрити стан персонажа"
              onClick={() => setIsOpen(false)}
            >
              ×
            </button>
            <h2 id="player-status-title">{displayName}</h2>
            <p className="player-status-position">
              Клітинка: {position.x + 1}, {position.y + 1}
            </p>
            <div className="player-status-overview">
              <HealthFigure bodyPartHp={bodyPartHp} size="large" />
              <div
                className="player-status-lives"
                role="img"
                aria-label={`Життів: ${lives}`}
              >
                <img
                  src="/assets/UI/Icons/Params/heart.png"
                  alt=""
                  draggable={false}
                />
                <span>{lives}</span>
              </div>
            </div>
            <dl className="player-status-health">
              <div><dt>Голова</dt><dd>{bodyPartHp.head}/1</dd></div>
              <div><dt>Тулуб</dt><dd>{bodyPartHp.body}/3</dd></div>
              <div><dt>Руки</dt><dd>{bodyPartHp.arms}/2</dd></div>
              <div><dt>Ноги</dt><dd>{bodyPartHp.legs}/2</dd></div>
            </dl>
          </section>
        </div>
      )}
    </>
  )
}
