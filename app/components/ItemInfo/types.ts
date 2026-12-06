import type { BodyPart } from '../../model/Characters/Player/types'
import type { ItemStats } from '../../model/Items/Item/types'

type ItemInfoStats = Omit<Partial<ItemStats>, 'bodyPartWeights'> & {
  bodyPartWeights?: Partial<Record<BodyPart, number>>
}

export interface ItemInfoItem {
  displayName: string
  description?: string
  image: string
  currentCharges?: number
  chargesPerGame?: number
  stats?: ItemInfoStats
}

export interface ItemInfoProps {
  item: ItemInfoItem | null
  onClose: () => void
}
