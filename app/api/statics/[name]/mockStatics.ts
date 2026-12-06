import type { StaticApiData } from '../../../model/Statics/StaticObject/types'

const mockStatics: Record<string, StaticApiData> = {
  box: {
    name: 'box',
    type: 'box',
    images: {
      full: '/assets/Statics/Images/box/full.png',
      half: '/assets/Statics/Images/box/half.png',
      zero: '/assets/Statics/Images/box/zero.png',
    },
    size: 1.15,
    stats: {
      hp: 11,
      movementPenalty: 2,
    },
  },
  boxes: {
    name: 'boxes',
    type: 'boxes',
    images: {
      full: '/assets/Statics/Images/boxes/full.png',
      half: '/assets/Statics/Images/boxes/half.png',
      zero: '/assets/Statics/Images/boxes/zero.png',
    },
    size: 1.05,
    stats: {
      hp: 26,
      movementPenalty: 2,
    },
  },
  barrel: {
    name: 'barrel',
    type: 'barrel',
    images: {
      full: '/assets/Statics/Images/barrel/full.png',
      half: '/assets/Statics/Images/barrel/half.png',
      zero: '/assets/Statics/Images/barrel/zero.png',
    },
    size: 1.1,
    stats: {
      hp: 16,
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
