'use client'

import type {
  BodyPart,
  BodyPartHp,
} from '../../model/Characters/Player/types'
import Dialog from '../Dialog/Dialog'
import { HealthFigure } from '../PlayerStatus/PlayerStatus'
import './HealTargetDialog.css'

export interface HealTargetDialogProps {
  bodyPartHp: BodyPartHp
  onSelect: (bodyPart: BodyPart) => void
  onClose: () => void
}

export default function HealTargetDialog({
  bodyPartHp,
  onSelect,
  onClose,
}: HealTargetDialogProps) {
  return (
    <Dialog
      className="heal-target-dialog"
      backdropClassName="heal-target-backdrop"
      labelledBy="heal-target-title"
      closeLabel="Закрити вибір рани"
      onClose={onClose}
    >
      <div className="heal-target-info">
        <h2 id="heal-target-title">Виберіть рану для лікування</h2>
      </div>
      <HealthFigure
        bodyPartHp={bodyPartHp}
        size="large"
        onWoundSelect={onSelect}
      />
    </Dialog>
  )
}
