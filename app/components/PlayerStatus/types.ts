import type { BodyPartHp } from '../../model/Player/types'

export interface PlayerStatusProps {
  displayName: string
  bodyPartHp: BodyPartHp
  lives: number
  onOpen: () => void
}
