import type { ItemData } from '../../model/Items/Item/types'

export interface ItemInfoProps {
  item: ItemData | null
  onClose: () => void
  armorDurability?: number
  discard?: { cost: number; disabled: boolean; onClick: () => void }
}
