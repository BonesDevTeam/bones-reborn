import type { StaticApiData } from '../../../model/Statics/StaticObject/types'

const mockStatics: Record<string, StaticApiData> = {
  box: {
    name: 'box',
    type: 'box',
    description:
      'Може стати укриттям у перестрілці, але довго під вогнем не протримається.',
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
    description:
      'Три ящики, складені один на одного, утворюють міцне укриття, яке не так просто рознести.',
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
    description:
      'Важка бочка може стати надійним укриттям. Головне — встигнути сховатися за нею.',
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
    description:
      'Сходи сполучають різні частини корабля. У темряві трюму важко розгледіти, де саме опинишся після спуску, тож вони можуть вивести біля будь-яких інших сходів.',
    images: {
      default: '/assets/Statics/Images/stairs/stairs.png',
    },
    stats: {
      movementPenalty: 2,
    },
  },
}

export default mockStatics
