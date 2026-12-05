import type { ItemData } from '../../../model/Item/types'
import { mockBullets, mockReactions } from '../../animations/mockAnimations'

// Values are taken from the legacy Pistol.json config.
const mockItems: Record<string, ItemData> = {
  pistol: {
    name: 'pistol',
    displayName: 'Пістолет',
    image: '/assets/Items/Images/Pistol/default.png',
    type: 'pistol',
    stats: {
      radius: 8,
      minDamage: 2,
      maxDamage: 12,
      maxCharges: 3,
      useCost: 1,
      accurateDistance: 2,
      reload: 0,
    },
    bullet: mockBullets.pistolBullet,
    reactions: {
      static: mockReactions.explosion,
      player: mockReactions.blood,
    },
  },
}

export default mockItems
