'use client'

import { useEffect } from 'react'
import { createStaticFromJSON } from '../../model/StaticObject/createStatic'
import { HealthFigure } from '../PlayerStatus/PlayerStatus'
import type { MapInfoProps } from './types'
import './MapInfo.css'

const BODY_PARTS = [
  { key: 'head', label: 'Голова', max: 1 },
  { key: 'body', label: 'Тулуб', max: 3 },
  { key: 'arms', label: 'Руки', max: 2 },
  { key: 'legs', label: 'Ноги', max: 2 },
] as const

export default function MapInfo({ info, onClose }: MapInfoProps) {
  useEffect(() => {
    if (!info) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [info, onClose])

  if (!info) return null

  const playerInfo = info.kind === 'player' ? info : null
  const box = info.kind === 'box' ? createStaticFromJSON(info.data) : null

  return (
    <div
      className="map-info-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="map-info-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-info-title"
      >
        <button
          type="button"
          className="map-info-close"
          aria-label="Закрити інформацію"
          onClick={onClose}
        >
          ×
        </button>
        <h2 id="map-info-title">
          {playerInfo?.data.displayName ?? 'Ящик'}
        </h2>
        <p className="map-info-position">
          Клітинка: {info.position.x + 1}, {info.position.y + 1}
        </p>
        {playerInfo ? (
          <div className="map-info-player">
            <div className="map-info-player-overview">
              <HealthFigure bodyPartHp={playerInfo.data.bodyPartHp} size="large" />
              <div className="map-info-lives">
                <img
                  src="/assets/UI/Icons/Params/heart.png"
                  alt=""
                  draggable={false}
                />
                <span>{playerInfo.data.lives}</span>
              </div>
            </div>
            <div className="map-info-player-details">
              <dl className="map-info-health">
                {BODY_PARTS.map(({ key, label, max }) => (
                  <div key={key}>
                    <dt>{label}</dt>
                    <dd>{playerInfo.data.bodyPartHp[key]}/{max}</dd>
                  </div>
                ))}
              </dl>
              <p>
                Очки руху: {playerInfo.data.currentMovePoints ?? playerInfo.data.maxMovePoints}/
                {playerInfo.data.maxMovePoints}
              </p>
              <p>
                Предмети:{' '}
                {playerInfo.data.inventory.length
                  ? playerInfo.data.inventory
                      .map(({ displayName }) => displayName)
                      .join(', ')
                  : 'немає'}
              </p>
            </div>
          </div>
        ) : box && (
          <div className="map-info-box">
            <img src={box.image} alt="" draggable={false} />
            <div>
              <p>
                Міцність: {box.currentHp}/{box.maxHp}
              </p>
              <p>
                Стан:{' '}
                {box.state === 'full'
                  ? 'цілий'
                  : box.state === 'half'
                    ? 'пошкоджений'
                    : 'знищений'}
              </p>
              <p>{box.isPassable ? 'Прохід вільний' : 'Непрохідна перешкода'}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
