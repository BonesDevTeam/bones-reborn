import type { BodyPartHp } from '../../model/Characters/Player/types'

export interface PlayerStatusProps {
  displayName: string
  bodyPartHp: BodyPartHp
  lives: number | '∞'
  onOpen: () => void
}
