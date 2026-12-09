import type { ItemData } from '../../../model/Items/Item/types'
import { mockBullets, mockReactions } from '../../animations/mockAnimations'

const mockItems: Record<string, ItemData> = {
  rumBottle: {
    name: 'rumBottle',
    displayName: 'Пляшка рому',
    description:
      'Добрий ром лікує рани, а порожня пляшка стане переконливим аргументом у суперечці.',
    image: '/assets/Items/Images/RumBottle/default.png',
    type: 'rumBottle',
    stats: {
      radius: 4,
      minDamage: 19,
      maxDamage: 25,
      playerDamage: 1,
      bodyPartWeights: { head: 1, body: 2, arms: 4, legs: 1 },
      maxCharges: 1,
      chargesPerGame: 2,
      useCost: 3,
      healValue: 1,
      missesPerCell: 0.5,
      accurateDistance: 1,
    },
    bullet: mockBullets.rumFlip,
    reactions: {
      static: { ...mockReactions.airPoof, splashRange: 0.19 },
      player: { ...mockReactions.airPoof, splashRange: 0.19 },
      miss: { ...mockReactions.airPoof, splashRange: 0.19 },
    },
  },
  chicken: {
    name: 'chicken',
    displayName: 'Курка кухаря',
    description:
      'Смажена курка, приберегена для найважчої миті. Її аромат здатен примирити навіть найголодніший екіпаж.',
    image: '/assets/Items/Images/Chicken/default.png',
    type: 'chicken',
    stats: {
      maxCharges: 1,
      useCost: 0,
      chargesPerGame: 4,
      restoreMovePoints: 5,
    },
  },
  medkit: {
    name: 'medkit',
    displayName: 'Аптечка',
    description:
      'Набір перев’язувальних матеріалів і ліків. Допоможе поставити на ноги — якщо встигнути скористатися.',
    image: '/assets/Items/Images/Medkit/default.png',
    type: 'medkit',
    stats: {
      maxCharges: 2,
      useCost: 1,
      chargesPerGame: 2,
      healValue: 1,
    },
  },
  mineInstaller: {
    name: 'mineInstaller',
    displayName: 'Міна',
    description:
      'Тиха пастка для необачних: один крок — і вибух розбудить усе довкола.',
    image: '/assets/Items/Images/MineInstaller/default.png',
    type: 'mineInstaller',
    stats: {
      maxCharges: 3,
      useCost: 2,
      chargesPerGame: 3,
      radius: 1,
    },
  },
  cleaver: {
    name: 'cleaver',
    displayName: 'Тесак',
    description:
      'Важкий кухонний тесак, створений для роботи з м’ясом. У тісному трюмі він стає не менш переконливим аргументом.',
    image: '/assets/Items/Images/Cleaver/default.png',
    type: 'cleaver',
    stats: {
      radius: 1,
      minDamage: 2,
      maxDamage: 12,
      maxCharges: 2,
      useCost: 1,
      playerDamage: 1,
      bodyPartWeights: { head: 1, body: 3, arms: 2, legs: 2 },
    },
    reactions: {
      static: mockReactions.explosion,
      player: mockReactions.blood,
      miss: mockReactions.airPoof,
    },
  },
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
      bodyPartWeights: { head: 1, body: 3, arms: 2, legs: 2 },
      missesPerCell: 2,
      accurateDistance: 2,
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
      maxCharges: 1,
      chargesPerGame: 3,
      useCost: 2,
      playerDamage: 1,
      bodyPartWeights: { head: 1, body: 3, arms: 2, legs: 2 },
      missesPerCell: 0.5,
      accurateDistance: 4,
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
