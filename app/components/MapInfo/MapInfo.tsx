'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ItemData } from '../../model/Items/Item/types'
import { createStaticFromJSON } from '../../model/Statics/StaticObject/createStatic'
import type { StaticType } from '../../model/Statics/StaticObject/types'
import Player from '../../model/Characters/Player/Player'
import { HealthFigure } from '../PlayerStatus/PlayerStatus'
import Dialog from '../Dialog/Dialog'
import ItemInfo from '../ItemInfo/ItemInfo'
import type { MapInfoProps } from './types'
import './MapInfo.css'

const ITEM_LONG_PRESS_MS = 450
const ITEM_MOVE_THRESHOLD = 8
const BODY_PARTS = [
  { key: 'head', label: 'Голова', image: 'head.png', max: 1 },
  { key: 'body', label: 'Тулуб', image: 'body.png', max: 3 },
  { key: 'arms', label: 'Руки', image: 'arms.png', max: 2 },
  { key: 'legs', label: 'Ноги', image: 'legs.png', max: 2 },
] as const

const PARAM_ICON_PATH = '/assets/UI/Icons/Params/'
const ACTION_POINTS_ICON = '/assets/UI/Icons/Units/mp.png'
const STATIC_NAMES: Record<StaticType, string> = {
  box: 'Ящик',
  stairs: 'Сходи',
  barrel: 'Бочка',
  boxes: 'Ящики',
}

export default function MapInfo({ info, onClose }: MapInfoProps) {
  const [infoItem, setInfoItem] = useState<ItemData | null>(null)
  const itemHoldTimerRef = useRef<number | null>(null)
  const itemHoldOriginRef = useRef<{ x: number; y: number } | null>(null)

  const clearItemHold = useCallback(() => {
    if (itemHoldTimerRef.current !== null) {
      window.clearTimeout(itemHoldTimerRef.current)
      itemHoldTimerRef.current = null
    }
    itemHoldOriginRef.current = null
  }, [])

  useEffect(() => {
    if (!info) return undefined

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !infoItem) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [info, infoItem, onClose])

  useEffect(() => {
    if (info) return
    clearItemHold()
    setInfoItem(null)
  }, [info, clearItemHold])

  useEffect(
    () => () => {
      if (itemHoldTimerRef.current !== null) {
        window.clearTimeout(itemHoldTimerRef.current)
      }
    },
    [],
  )

  if (!info) return null

  const playerInfo = info.kind === 'player' ? info : null
  const staticObject =
    info.kind === 'static' ? createStaticFromJSON(info.data) : null
  const player = playerInfo ? Player.fromJSON(playerInfo.data) : null
  const title =
    info.kind === 'player'
      ? info.data.displayName
      : STATIC_NAMES[info.data.type]
  const description =
    playerInfo?.data.description?.trim() || staticObject?.description?.trim()

  return (
    <>
      <Dialog
        className="map-info-dialog"
        backdropClassName="map-info-backdrop"
        labelledBy="map-info-title"
        closeLabel="Закрити інформацію"
        closeOnEscape={false}
        onClose={onClose}
      >
        <header className="map-info-header">
          <h2 id="map-info-title">
            {playerInfo && (
              <img src={playerInfo.data.image} alt="" draggable={false} />
            )}
            <span>{title}</span>
          </h2>
          <p className="map-info-position">
            <img
              src="/assets/UI/Icons/Units/cell.png"
              alt="Клітинка"
              draggable={false}
            />
            {info.position.x + 1}, {info.position.y + 1}
          </p>
        </header>
        {description && (
          <details className="map-info-description">
            <summary>Опис</summary>
            <div className="map-info-description-content">
              {playerInfo && (
                <img src={playerInfo.data.image} alt="" draggable={false} />
              )}
              <p>{description}</p>
            </div>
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
              {player && (
                <div className="map-info-penalties" aria-label="Поточні штрафи">
                  <h3>Поточні штрафи</h3>
                  <p>
                    <span>Переміщення</span>
                    <strong>
                      +{player.movementWoundPenalty}
                      <img src={ACTION_POINTS_ICON} alt="очок дії" />
                    </strong>
                  </p>
                  <p>
                    <span>Використання предметів</span>
                    <strong>
                      +{player.itemUseWoundPenalty}
                      <img src={ACTION_POINTS_ICON} alt="очок дії" />
                    </strong>
                  </p>
                </div>
              )}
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
                    ? playerInfo.data.inventory.map((item, index) => (
                        <button
                          key={`${item.name}-${index}`}
                          type="button"
                          aria-label={`Утримуйте, щоб переглянути: ${item.displayName}`}
                          title={item.displayName}
                          onContextMenu={(event) => event.preventDefault()}
                          onPointerDown={(event) => {
                            clearItemHold()
                            if (!event.isPrimary || event.button !== 0) return

                            itemHoldOriginRef.current = {
                              x: event.clientX,
                              y: event.clientY,
                            }
                            itemHoldTimerRef.current = window.setTimeout(() => {
                              itemHoldTimerRef.current = null
                              itemHoldOriginRef.current = null
                              setInfoItem(item)
                            }, ITEM_LONG_PRESS_MS)
                          }}
                          onPointerMove={(event) => {
                            const origin = itemHoldOriginRef.current
                            if (
                              origin &&
                              Math.hypot(
                                event.clientX - origin.x,
                                event.clientY - origin.y,
                              ) >= ITEM_MOVE_THRESHOLD
                            ) {
                              clearItemHold()
                            }
                          }}
                          onPointerUp={clearItemHold}
                          onPointerLeave={clearItemHold}
                          onPointerCancel={clearItemHold}
                          onClick={(event) => {
                            if (event.detail === 0) setInfoItem(item)
                          }}
                        >
                          <img src={item.image} alt="" draggable={false} />
                        </button>
                      ))
                    : <span aria-label="Предметів немає">—</span>}
                </div>
              </div>
            </div>
          </div>
        ) : staticObject && (
          <div className="map-info-static">
            <img src={staticObject.image} alt="" draggable={false} />
            <div>
              {staticObject.currentHp !== undefined &&
                staticObject.maxHp !== undefined && (
                  <p>
                    Міцність: {staticObject.currentHp}/{staticObject.maxHp}
                  </p>
                )}
              {staticObject.currentHp !== undefined && (
                <p>
                  Стан:{' '}
                  {staticObject.state === 'full'
                    ? 'цілий'
                    : staticObject.state === 'half'
                      ? 'пошкоджений'
                      : 'знищений'}
                </p>
              )}
              <p>
                {staticObject.isPassable
                  ? 'Прохід вільний'
                  : 'Непрохідна перешкода'}
              </p>
              <p>Штраф руху: {staticObject.movementPenalty}</p>
            </div>
          </div>
        )}
      </Dialog>
      <ItemInfo item={infoItem} onClose={() => setInfoItem(null)} />
    </>
  )
}
