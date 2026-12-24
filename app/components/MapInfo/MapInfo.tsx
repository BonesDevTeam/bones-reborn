'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ItemData } from '../../model/Items/Item/types'
import { createStaticFromJSON } from '../../model/Statics/StaticObject/createStatic'
import Chest from '../../model/Statics/Chest/Chest'
import Cannon from '../../model/Statics/Cannon/Cannon'
import Player from '../../model/Characters/Player/Player'
import { HealthFigure } from '../PlayerStatus/PlayerStatus'
import Dialog from '../Dialog/Dialog'
import ItemInfo from '../ItemInfo/ItemInfo'
import type { MapInfoObject, MapInfoProps } from './types'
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

export default function MapInfo({ info, itemTemplates, onClose, ownName, doubloons }: MapInfoProps) {
  const [infoItem, setInfoItem] = useState<ItemData | null>(null)
  const [infoArmorDurability, setInfoArmorDurability] = useState<
    number | undefined
  >(undefined)
  const [selectedObject, setSelectedObject] = useState<MapInfoObject | null>(
    null,
  )
  const itemHoldTimerRef = useRef<number | null>(null)
  const itemHoldOriginRef = useRef<{ x: number; y: number } | null>(null)

  const openItemInfo = (item: ItemData, durability?: number) => {
    setInfoItem(item)
    setInfoArmorDurability(durability)
  }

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
      if (event.key !== 'Escape' || infoItem) return
      if (info.kind === 'cell' && selectedObject) {
        setSelectedObject(null)
      } else {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [info, infoItem, onClose, selectedObject])

  useEffect(() => {
    setSelectedObject(null)
    if (!info) {
      clearItemHold()
      setInfoItem(null)
      setInfoArmorDurability(undefined)
    }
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

  const playerData =
    info.kind === 'player'
      ? info.data
      : info.kind === 'cell' && selectedObject?.kind === 'player'
        ? selectedObject.data
        : null
  const staticObjects =
    info.kind === 'static'
      ? info.data.map(createStaticFromJSON)
      : info.kind === 'cell' && selectedObject?.kind === 'static'
        ? [createStaticFromJSON(selectedObject.data)]
        : []
  const player = playerData ? Player.fromJSON(playerData) : null
  const title =
    playerData
      ? playerData.displayName
      : staticObjects.length > 1
        ? 'Об’єкти клітинки'
        : staticObjects[0]
          ? staticObjects[0].displayName
          : 'Об’єкти клітинки'
  const description =
    playerData?.description?.trim() ||
    (staticObjects.length === 1
      ? staticObjects[0].description?.trim()
      : undefined)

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
        {info.kind === 'cell' && selectedObject && (
          <button
            type="button"
            className="map-info-back"
            onClick={() => setSelectedObject(null)}
          >
            ‹ Об’єкти клітинки
          </button>
        )}
        <header className="map-info-header">
          <h2 id="map-info-title">
            {playerData && (
              <img src={playerData.image} alt="" draggable={false} />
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
        {info.kind === 'cell' && !selectedObject && (
          <p>
            {info.moveCost === null
              ? 'Клітинка непрохідна'
              : `Вартість пересування через клітинку: ${info.moveCost} ОД`}
          </p>
        )}
        {info.kind === 'cell' && !selectedObject && (
          <div className="map-info-cell-objects" aria-label="Об’єкти клітинки">
            {info.players.map((data, index) => (
              <button
                type="button"
                key={`player-${data.name}-${index}`}
                onClick={() => setSelectedObject({ kind: 'player', data })}
              >
                <img src={data.image} alt="" draggable={false} />
                <span>{data.displayName}</span>
              </button>
            ))}
            {info.statics.map((data, index) => (
              <button
                type="button"
                key={`static-${data.name}-${index}`}
                onClick={() => setSelectedObject({ kind: 'static', data })}
              >
                <img
                  src={createStaticFromJSON(data).image}
                  style={(data.type === 'fire' && (data.fireLevel ?? 1) > 1) ||
                    (data.type === 'powerStation' && data.currentHp !== 0)
                    ? { objectFit: 'cover', objectPosition: 'left' } : undefined}
                  alt=""
                  draggable={false}
                />
                <span>{data.displayName}</span>
              </button>
            ))}
          </div>
        )}
        {description && (
          <details className="map-info-description">
            <summary>Опис</summary>
            <div className="map-info-description-content">
              {playerData && (
                <img src={playerData.image} alt="" draggable={false} />
              )}
              <p>{description}</p>
            </div>
          </details>
        )}
        {playerData ? (
          <div className="map-info-player">
            <div className="map-info-player-overview">
              <HealthFigure bodyPartHp={playerData.bodyPartHp} size="large" />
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
                    <dd>{playerData.bodyPartHp[key]}/{max}</dd>
                  </div>
                ))}
              </dl>
              <div
                className="map-info-lives"
                role="img"
                aria-label={`Життів: ${playerData.unlimitedLives ? '∞' : playerData.lives}` +
                  (playerData.displayName === ownName && doubloons !== undefined ? `, дублонів: ${doubloons}` : '')}
              >
                <img
                  src="/assets/UI/Icons/Params/heart.png"
                  alt=""
                  draggable={false}
                />
                <span>{playerData.unlimitedLives ? '∞' : playerData.lives}</span>
                {playerData.displayName === ownName && doubloons !== undefined && <>
                  <img src="/assets/UI/Icons/Units/doubloon.png" alt="Дублони" draggable={false} />
                  <span>{doubloons}</span>
                </>}
              </div>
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
                  {playerData.currentMovePoints ?? playerData.maxMovePoints}/
                  {playerData.maxMovePoints}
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
                  {playerData.inventory.length
                    ? playerData.inventory.map((item, index) => (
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
                              openItemInfo(item)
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
                            if (event.detail === 0) openItemInfo(item)
                          }}
                        >
                          <img src={item.image} alt="" draggable={false} />
                        </button>
                      ))
                    : <span aria-label="Предметів немає">—</span>}
                </div>
              </div>
              <div className="map-info-armor" role="group" aria-label="Броня">
                <img
                  className="map-info-inventory-icon"
                  src="/assets/UI/Icons/Params/shield.png"
                  alt="Броня"
                  draggable={false}
                />
                <div className="map-info-inventory-items map-info-armor-items">
                  {playerData.armor?.length ? (
                    playerData.armor.map((equippedArmor, index) => {
                      const item = itemTemplates.get(equippedArmor.name)
                      if (!item || item.type !== 'armor') {
                        return (
                          <span
                            key={`${equippedArmor.name}-${index}`}
                            role="alert"
                          >
                            Броню не завантажено
                          </span>
                        )
                      }

                      return (
                        <button
                          key={`${equippedArmor.name}-${index}`}
                          className={
                            equippedArmor.durability > 0
                              ? ''
                              : 'map-info-armor-spent'
                          }
                          type="button"
                          aria-label={`${item.displayName}: міцність ${equippedArmor.durability}`}
                          title={`${item.displayName}: міцність ${equippedArmor.durability}`}
                          onClick={() =>
                            openItemInfo(item, equippedArmor.durability)
                          }
                        >
                          <img src={item.image} alt="" draggable={false} />
                        </button>
                      )
                    })
                  ) : (
                    <span aria-label="Броні немає">—</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : staticObjects.length > 0 && (
          <div className="map-info-static-list">
            {staticObjects.map((staticObject, index) => (
              <section
                className="map-info-static-item"
                key={`${staticObject.name}-${index}`}
              >
                {staticObjects.length > 1 && (
                  <h3>{staticObject.displayName}</h3>
                )}
                <div className="map-info-static">
                  <img
                    src={staticObject.image}
                    style={(staticObject.type === 'fire' && staticObject.state !== 'small') ||
                      (staticObject.type === 'powerStation' && staticObject.state !== 'zero')
                      ? { objectFit: 'cover', objectPosition: 'left' } : undefined}
                    alt=""
                    draggable={false}
                  />
                  <div>
                    {staticObject.type === 'fire' && (
                      <p>Полум’я: {staticObject.state === 'big' ? 'велике' :
                        staticObject.state === 'mid' ? 'середнє' : 'мале'}</p>
                    )}
                    {staticObjects.length > 1 &&
                      staticObject.description?.trim() && (
                        <p>{staticObject.description}</p>
                      )}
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
                    {staticObject.isPassable && (
                      <p>Штраф руху: {staticObject.movementPenalty}</p>
                    )}
                    {staticObject instanceof Cannon && staticObject.state !== 'zero' && (
                      <>
                        <p>Зона вогню: {staticObject.cannon.minRange}–{staticObject.cannon.maxRange} клітинок</p>
                        <p>Боєзапас: {staticObject.cannon.ammo}/{staticObject.cannon.magazine}</p>
                        <p>Перезарядка: {staticObject.cannon.reload} ходів</p>
                        {staticObject.cannon.cooldown > 0 && <p>До готовності: {staticObject.cannon.cooldown}</p>}
                      </>
                    )}
                    {staticObject.type === 'oil' &&
                      staticObject.fuseTurnsRemaining !== undefined && (
                        <p>
                          Ходів до висихання: {staticObject.fuseTurnsRemaining}
                        </p>
                      )}
                    {staticObject instanceof Chest &&
                      (staticObject.chest.canInspect ? (
                        <div>
                          <strong>
                            {staticObject.name === 'instruments'
                              ? 'Інструменти видаються по черзі'
                              : staticObject.name === 'chArmor'
                              ? 'Одяг на стійці'
                              : 'Вміст скрині'}
                          </strong>
                          {staticObject.chest.remainingItems.length ? (
                            <div className="map-info-inventory-items map-info-chest-items">
                              {[...new Set(staticObject.chest.remainingItems)].map((name) => {
                                const item = itemTemplates.get(name)
                                const count = staticObject.chest.mode === 'fixed' && staticObject.chest.replenish
                                  ? '∞' : staticObject.chest.remainingItems.filter(
                                  (itemName) => itemName === name,
                                ).length
                                if (!item) {
                                  return <p key={name} role="alert">Не вдалося завантажити предмет</p>
                                }
                                return (
                                  <button
                                    className="map-info-chest-item"
                                    key={name}
                                    type="button"
                                    aria-label={`${item.displayName}, кількість: ${count}. Переглянути предмет`}
                                    title={item.displayName}
                                    onClick={() => openItemInfo(item)}
                                  >
                                    <img src={item.image} alt="" draggable={false} />
                                    <span aria-hidden="true">{count}</span>
                                  </button>
                                )
                              })}
                            </div>
                          ) : (
                            <p>Порожньо</p>
                          )}
                        </div>
                      ) : (
                        <p>
                          {staticObject.name === 'chArmor'
                            ? 'Одяг на стійці прихований'
                            : 'Вміст скрині прихований'}
                        </p>
                      ))}
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </Dialog>
      <ItemInfo
        item={infoItem}
        armorDurability={infoArmorDurability}
        onClose={() => {
          setInfoItem(null)
          setInfoArmorDurability(undefined)
        }}
      />
    </>
  )
}
