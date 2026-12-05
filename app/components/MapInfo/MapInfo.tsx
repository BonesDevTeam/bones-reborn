'use client'

import { useEffect } from 'react'
import { createStaticFromJSON } from '../../model/StaticObject/createStatic'
import { HealthFigure } from '../PlayerStatus/PlayerStatus'
import type { MapInfoProps } from './types'
import './MapInfo.css'

const BODY_PARTS = [
  { key: 'head', label: 'Голова', image: 'head.png', max: 1 },
  { key: 'body', label: 'Тулуб', image: 'body.png', max: 3 },
  { key: 'arms', label: 'Руки', image: 'arms.png', max: 2 },
  { key: 'legs', label: 'Ноги', image: 'legs.png', max: 2 },
] as const

const PARAM_ICON_PATH = '/assets/UI/Icons/Params/'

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
  const playerDescription = playerInfo?.data.description?.trim()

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
          <img
            src="/assets/UI/Icons/Units/cell.png"
            alt="Клітинка"
            draggable={false}
          />
          {info.position.x + 1}, {info.position.y + 1}
        </p>
        {playerDescription && (
          <details className="map-info-description">
            <summary>Опис</summary>
            <p>{playerDescription}</p>
          </details>
        )}
        {playerInfo ? (
          <div className="map-info-player">
            <div className="map-info-player-overview">
              <HealthFigure bodyPartHp={playerInfo.data.bodyPartHp} size="large" />
              <div
                className="map-info-lives"
                role="img"
                aria-label={`Життів: ${playerInfo.data.lives}`}
              >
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
                {BODY_PARTS.map(({ key, label, image, max }) => (
                  <div key={key}>
                    <dt>
                      <img
                        src={`${PARAM_ICON_PATH}${image}`}
                        alt={label}
                        draggable={false}
                      />
                    </dt>
                    <dd>{playerInfo.data.bodyPartHp[key]}/{max}</dd>
                  </div>
                ))}
              </dl>
              <p className="map-info-points">
                <img
                  src="/assets/UI/Icons/Units/mp.png"
                  alt="Очки руху"
                  draggable={false}
                />
                <span>
                  {playerInfo.data.currentMovePoints ?? playerInfo.data.maxMovePoints}/
                  {playerInfo.data.maxMovePoints}
                </span>
              </p>
              <div className="map-info-inventory" role="group" aria-label="Предмети">
                <img
                  className="map-info-inventory-icon"
                  src="/assets/UI/Icons/Params/bag.png"
                  alt="Інвентар"
                  draggable={false}
                />
                <div className="map-info-inventory-items">
                  {playerInfo.data.inventory.length
                    ? playerInfo.data.inventory.map(({ name, displayName, image }) => (
                        <img
                          key={name}
                          src={image}
                          alt={displayName}
                          title={displayName}
                          draggable={false}
                        />
                      ))
                    : <span aria-label="Предметів немає">—</span>}
                </div>
              </div>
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
