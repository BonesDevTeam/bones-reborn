'use client'

import type {
  BodyPart,
  BodyPartHp,
} from '../../model/Characters/Player/types'
import type { PlayerStatusProps } from './types'
import './PlayerStatus.css'

type WoundName =
  | 'head'
  | 'arm-left'
  | 'arm-right'
  | 'body-left'
  | 'body-right'
  | 'leg-left'
  | 'leg-right'

interface WoundPosition {
  position: WoundName
  bodyPart: BodyPart
}

const ARM_WOUNDS: WoundPosition[] = [
  { position: 'arm-left', bodyPart: 'arms' },
  { position: 'arm-right', bodyPart: 'arms' },
]
const HEAD_WOUNDS: WoundPosition[] = [
  { position: 'head', bodyPart: 'head' },
]
const BODY_WOUNDS: WoundPosition[] = [
  { position: 'body-left', bodyPart: 'body' },
  { position: 'body-right', bodyPart: 'body' },
]
const LEG_WOUNDS: WoundPosition[] = [
  { position: 'leg-left', bodyPart: 'legs' },
  { position: 'leg-right', bodyPart: 'legs' },
]
const BODY_PART_LABELS: Record<BodyPart, string> = {
  head: 'голова',
  body: 'тулуб',
  arms: 'руки',
  legs: 'ноги',
}

function getWoundPositions(hp: BodyPartHp): WoundPosition[] {
  return [
    ...HEAD_WOUNDS.slice(0, 1 - hp.head),
    ...ARM_WOUNDS.slice(0, 2 - hp.arms),
    ...BODY_WOUNDS.slice(0, Math.min(2, 3 - hp.body)),
    ...LEG_WOUNDS.slice(0, 2 - hp.legs),
  ]
}

export function HealthFigure({
  bodyPartHp,
  size,
  onWoundSelect,
}: {
  bodyPartHp: BodyPartHp
  size: 'small' | 'large'
  onWoundSelect?: (bodyPart: BodyPart) => void
}) {
  return (
    <div className={`health-figure health-figure-${size}`}>
      <img
        className="health-figure-person"
        src="/assets/DamageSheet/Person.png"
        alt=""
        draggable={false}
      />
      {getWoundPositions(bodyPartHp).map(({ position, bodyPart }, index) =>
        onWoundSelect ? (
          <button
            key={`${position}-${index}`}
            type="button"
            className={`health-figure-wound-button is-${position}`}
            aria-label={`Вилікувати: ${BODY_PART_LABELS[bodyPart]}`}
            onClick={() => onWoundSelect(bodyPart)}
          >
            <img src="/assets/DamageSheet/wound.png" alt="" draggable={false} />
          </button>
        ) : (
          <img
            key={`${position}-${index}`}
            className={`health-figure-wound is-${position}`}
            src="/assets/DamageSheet/wound.png"
            alt=""
            draggable={false}
          />
        ),
      )}
    </div>
  )
}

export default function PlayerStatus({
  displayName,
  bodyPartHp,
  lives,
  onOpen,
}: PlayerStatusProps) {
  return (
    <button
      type="button"
      className="player-status-trigger"
      aria-label={`Стан персонажа: ${displayName}, життів: ${lives}`}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <HealthFigure bodyPartHp={bodyPartHp} size="small" />
    </button>
  )
}
