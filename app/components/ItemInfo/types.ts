import type { BodyPart } from '../../model/Player/types'
import type { WeaponStats } from '../../model/Item/types'

type ItemInfoStats = Omit<Partial<WeaponStats>, 'bodyPartWeights'> & {
  bodyPartWeights?: Partial<Record<BodyPart, number>>
}

export interface ItemInfoItem {
  displayName: string
  description?: string
  image: string
  currentCharges?: number
  stats?: ItemInfoStats
}

export interface ItemInfoProps {
  item: ItemInfoItem | null
  onClose: () => void
}
