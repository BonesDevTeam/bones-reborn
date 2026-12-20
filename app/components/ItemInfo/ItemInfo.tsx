'use client'

import Dialog from '../Dialog/Dialog'
import { createItemFromJSON } from '../../model/Items/Item/createItem'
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

export default function ItemInfo({
  item,
  onClose,
  armorDurability,
  discard,
}: ItemInfoProps) {
  if (!item) return null

  const stats = createItemFromJSON(item).infoStats
  const wornArmor =
    stats.durability !== undefined && armorDurability !== undefined
      ? { current: armorDurability, maximum: stats.durability }
      : null
  const armorCoverage = stats.protectedParts?.map((part) => (
    <img key={part} src={BODY_PARTS[part].image} alt={BODY_PARTS[part].label} />
  ))
  const accurateDistance = stats?.accurateDistance
  const missesPerCell = stats?.missesPerCell
  const maxChargesPerGame = stats?.chargesPerGame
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
    wornArmor !== null ||
    isNonNegativeNumber(stats?.radius) ||
    isNonNegativeNumber(stats?.healValue) ||
    isNonNegativeNumber(stats?.restoreMovePoints) ||
    isNumber(stats?.minDamage) ||
    isNumber(stats?.maxDamage) ||
    isNonNegativeNumber(stats?.playerDamage) ||
    isNonNegativeNumber(stats?.useCost) ||
    isNonNegativeNumber(stats?.durability) ||
    isNonNegativeNumber(item.currentCharges) ||
    isNonNegativeNumber(stats?.maxCharges) ||
    isNonNegativeNumber(maxChargesPerGame) ||
    isNonNegativeNumber(stats?.accurateDistance) ||
    hasBodyPartChances ||
    hasMissChance

  return (
    <Dialog
      className="item-info-dialog"
      backdropClassName="item-info-backdrop"
      labelledBy="item-info-title"
      closeLabel="Закрити інформацію про предмет"
      onClose={onClose}
    >
      <header className="item-info-header">
        <img src={item.image} alt="" draggable={false} />
        <h2 id="item-info-title">{item.displayName}</h2>
      </header>
      {item.description?.trim() && (
        <details className="item-info-description">
          <summary>Опис</summary>
          <div className="item-info-description-content">
            <img src={item.image} alt="" draggable={false} />
            <p>{item.description.split(/(?<!\p{L})(клітин(?:ок|к(?:а|и|у|ою|ам|ами|ах)|ці))(?!\p{L})/iu)
              .map((part, index) => index % 2
                ? <img key={index} src={CELL_ICON} alt={part} />
                : part)}</p>
          </div>
        </details>
      )}
      <dl className="item-info-stats">
        {wornArmor ? (
          <>
            <div>
              <dt>Міцність</dt>
              <dd>{wornArmor.current}/{wornArmor.maximum}</dd>
            </div>
            <div>
              <dt>Захищає</dt>
              <dd>{armorCoverage}</dd>
            </div>
          </>
        ) : (
          <>
        {isNonNegativeNumber(stats?.radius) && (
          <div>
            <dt>Радіус дії</dt>
            <dd>
              {stats?.radius}
              <img src={CELL_ICON} alt="клітин" />
            </dd>
          </div>
        )}
        {stats.repair && (
          <div><dt>Ремонт</dt><dd>+{stats.repair.min}–{stats.repair.max} HP</dd></div>
        )}
        {stats.missChance !== undefined && (
          <div><dt>Промах по персонажу</dt><dd>{Math.round(stats.missChance * 100)}%</dd></div>
        )}
        {stats.patchesHoles && (
          <div><dt>Латання пробоїни</dt><dd>1 удар</dd></div>
        )}
        {stats.buildsSmallBox && (
          <div><dt>Будівництво</dt><dd>Дошки → малий ящик</dd></div>
        )}
        {stats.blastDiameter !== undefined && (
          <div><dt>Зона вибуху</dt><dd>{stats.blastDiameter} × {stats.blastDiameter} <img src={CELL_ICON} alt="клітинки" /></dd></div>
        )}
        {stats.penetrationRange !== undefined && (
          <div><dt>Пробиття</dt><dd>До {stats.penetrationRange} <img src={CELL_ICON} alt="клітинок" /> по прямій</dd></div>
        )}
        {stats.pushDistance !== undefined && (
          <div><dt>Відштовхування</dt><dd>
            {stats.pushDistance === 1 ? '1' : `До ${stats.pushDistance}`}
            <img src={CELL_ICON} alt={stats.pushDistance === 1 ? 'клітинка' : 'клітинок'} />
          </dd></div>
        )}
        {hasDamageRange && (
          <div>
            <dt>Шкода об'єктам</dt>
            <dd>{stats?.minDamage}–{stats?.maxDamage}</dd>
          </div>
        )}
        {isNonNegativeNumber(stats?.healValue) && (
          <div>
            <dt>Лікування</dt>
            <dd>+{stats.healValue} HP</dd>
          </div>
        )}
        {isNonNegativeNumber(stats?.restoreMovePoints) && (
          <div>
            <dt>Відновлення очок руху</dt>
            <dd>
              +{stats.restoreMovePoints}
              <img src={ACTION_POINTS_ICON} alt="очок руху" />
            </dd>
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
        {isNonNegativeNumber(stats?.durability) && (
          <div>
            <dt>Міцність</dt>
            <dd>{stats.durability}</dd>
          </div>
        )}
        {armorCoverage && (
          <div>
            <dt>Захищає</dt>
            <dd>{armorCoverage}</dd>
          </div>
        )}
        {(isNonNegativeNumber(item.currentCharges) ||
          isNonNegativeNumber(stats?.maxCharges)) && (
          <div>
            <dt>Заряди на хід</dt>
            <dd>
              {isNonNegativeNumber(item.currentCharges) &&
              isNonNegativeNumber(stats?.maxCharges)
                ? `${item.currentCharges}/${stats?.maxCharges}`
                : item.currentCharges ?? stats?.maxCharges}
            </dd>
          </div>
        )}
        {isNonNegativeNumber(maxChargesPerGame) && (
          <div>
            <dt>Заряди на гру</dt>
            <dd>
              {item.chargesPerGame ?? maxChargesPerGame}/{maxChargesPerGame}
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
          </>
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
      {discard && (
        <button type="button" className="item-info-discard"
          disabled={discard.disabled} onClick={discard.onClick}>
          Викинути предмет · {discard.cost}
          <img src={ACTION_POINTS_ICON} alt="ОД" />
        </button>
      )}
    </Dialog>
  )
}
