import type { ItemData } from '../../../model/Items/Item/types'
import { mockBullets, mockReactions } from '../../animations/mockAnimations'

// Values are taken from the legacy Pistol.json config.
const mockItems: Record<string, ItemData> = {
  pistol: {
    name: 'pistol',
    displayName: 'Пістолет',
    description:
      'Вірна зброя кожного матроса. Щоправда, її ефективність різко падає зі збільшенням відстані до цілі.',
    image: '/assets/Items/Images/Pistol/default.png',
    type: 'pistol',
    stats: {
      radius: 8,
      minDamage: 2,
      maxDamage: 12,
      maxCharges: 3,
      useCost: 1,
      playerDamage: 1,
      bodyPartWeights: { head: 1, body: 2, arms: 1, legs: 1 },
      missesPerCell: 1,
      accurateDistance: 2,
      reload: 0,
    },
    bullet: mockBullets.pistolBullet,
    reactions: {
      static: mockReactions.explosion,
      player: mockReactions.blood,
      miss: mockReactions.airPoof,
    },

  },
  rifle: {
    name: 'rifle',
    displayName: 'Гвинтівка',
    description:
      'Небезпечна, добре відкалібрована зброя. Єдиний недолік — зі збільшенням відстані вона втрачає точність.',
    image: '/assets/Items/Images/Rifle/default.png',
    type: 'rifle',
    stats: {
      radius: 12,
      minDamage: 4,
      maxDamage: 15,
      maxCharges: 2,
      useCost: 2,
      playerDamage: 1,
      bodyPartWeights: { head: 2, body: 2, arms: 2, legs: 2 },
      missesPerCell: 0.5,
      accurateDistance: 4,
      reload: 0,
    },
    bullet: mockBullets.pistolBullet,
    reactions: {
      static: mockReactions.explosion,
      player: mockReactions.blood,
      miss: mockReactions.airPoof,
    },
  },
}

export default mockItems
