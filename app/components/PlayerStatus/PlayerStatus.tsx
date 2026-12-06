'use client'

import type { BodyPartHp } from '../../model/Characters/Player/types'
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
