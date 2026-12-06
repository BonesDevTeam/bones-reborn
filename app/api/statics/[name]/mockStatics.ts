import type { StaticApiData } from '../../../model/StaticObject/types'

const mockStatics: Record<string, StaticApiData> = {
  box: {
    name: 'box',
    type: 'box',
    images: {
      full: '/assets/Statics/Images/box/full.png',
      half: '/assets/Statics/Images/box/half.png',
      zero: '/assets/Statics/Images/box/zero.png',
    },
    stats: {
      hp: 11,
      movementPenalty: 2,
    },
  },
  stairs: {
    name: 'stairs',
    type: 'stairs',
    images: {
      default: '/assets/Statics/Images/stairs/stairs.png',
    },
    stats: {
      movementPenalty: 2,
    },
  },
}

export default mockStatics
