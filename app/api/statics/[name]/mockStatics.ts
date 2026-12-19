import type { StaticApiData } from '../../../model/Statics/StaticObject/types'

const mockStatics: Record<string, StaticApiData> = {
  sniperCannon: {
    name: 'sniperCannon',
    displayName: 'Снайперська гармата',
    type: 'cannon',
    description: 'Якщо ти бачиш цю пушку, вона бачить тебе',
    images: {
      full: '/assets/Statics/Images/sniperCannon/full.png',
      half: '/assets/Statics/Images/sniperCannon/half.png',
      empty: '/assets/Statics/Images/sniperCannon/empty.png',
      zero: '/assets/Statics/Images/sniperCannon/zero.png',
    },
    stats: { hp: 26, movementPenalty: 2 },
    cannon: { weapon: 'rifle', minRange: 3, maxRange: 7, magazine: 3, reload: 6 },
  },
  rocketCannon: {
    name: 'rocketCannon',
    displayName: 'Гармата-ракетниця',
    type: 'cannon',
    description: 'Розривна сила!',
    images: {
      full: '/assets/Statics/Images/rocketCannon/full.png',
      half: '/assets/Statics/Images/rocketCannon/half.png',
      empty: '/assets/Statics/Images/rocketCannon/empty.png',
      zero: '/assets/Statics/Images/rocketCannon/zero.png',
    },
    stats: { hp: 34, movementPenalty: 2 },
    cannon: { weapon: 'rocketLauncher', minRange: 3, maxRange: 4, magazine: 1, reload: 5 },
  },
  oilCannon: {
    name: 'oilCannon',
    displayName: 'Мазутна гармата',
    type: 'cannon',
    description: 'З неї явно щось підтікає',
    images: {
      full: '/assets/Statics/Images/oilCannon/full.png',
      half: '/assets/Statics/Images/oilCannon/half.png',
      empty: '/assets/Statics/Images/oilCannon/empty.png',
      zero: '/assets/Statics/Images/oilCannon/zero.png',
    },
    stats: { hp: 38, movementPenalty: 2 },
    cannon: { weapon: 'oilTanker', minRange: 3, maxRange: 5, magazine: 2, reload: 4 },
  },
  water: {
    name: 'water',
    displayName: 'Морська вода',
    type: 'water',
    description: 'Чому на палубі мокро?',
    images: {
      solo: '/assets/Statics/Images/water/solo.png',
      ledge: '/assets/Statics/Images/water/ledge.png',
      straight: '/assets/Statics/Images/water/straight.png',
      cornerBorder: '/assets/Statics/Images/water/cornerBorder.png',
      corner: '/assets/Statics/Images/water/corner.png',
      edgeBorderLR: '/assets/Statics/Images/water/edgeBorderLR.png',
      edgeBorderR: '/assets/Statics/Images/water/edgeBorderR.png',
      edgeBorderL: '/assets/Statics/Images/water/edgeBorderL.png',
      edge: '/assets/Statics/Images/water/edge.png',
      cross: '/assets/Statics/Images/water/cross.png',
      tripleBorder: '/assets/Statics/Images/water/tripleBorder.png',
      diagonalBorder: '/assets/Statics/Images/water/diagonalBorder.png',
      doubleBorder: '/assets/Statics/Images/water/doubleBorder.png',
      border: '/assets/Statics/Images/water/border.png',
      overall: '/assets/Statics/Images/water/overall.png',
    },
    size: 1.02,
    stats: { movementPenalty: 0 },
  },
  waterHole: {
    name: 'waterHole',
    displayName: 'Пробоїна',
    type: 'waterHole',
    description: 'Якщо її не залатати, корабель піде на дно.',
    images: {
      empty: '/assets/Statics/Images/waterHole/emptyHole.png',
      little: '/assets/Statics/Images/waterHole/littleFilledHole.png',
      half: '/assets/Statics/Images/waterHole/halfFilledHole.png',
      full: '/assets/Statics/Images/waterHole/fullFilledHole.png',
    },
    stats: { movementPenalty: 0 },
  },
  ratsNest: {
    name: 'ratsNest',
    type: 'ratsNest',
    displayName: 'Щуряче гніздо',
    description: 'Під дошками щось шарудить. Схоже, на кораблі з’явилася ще одна команда.',
    images: {
      empty: '/assets/Statics/Images/ratsNest/empty.png',
      full: '/assets/Statics/Images/ratsNest/full.png',
      zero: '/assets/Statics/Images/ratsNest/zero.png',
    },
    stats: { hp: 30, movementPenalty: 2 },
  },
  boards: {
    name: 'boards',
    displayName: 'Дошки',
    description: 'Ще кілька ударів молотком — і на палубі стоятиме новий ящик.',
    type: 'boards',
    images: { full: '/assets/Statics/Images/boards/full.png' },
    stats: { movementPenalty: 2 },
  },
  powerStation: {
    name: 'powerStation',
    displayName: 'Електростанція',
    type: 'powerStation',
    description: 'Живить усі життєво важливі системи корабля. Коли згасне остання станція, екіпаж буде приречений.',
    images: {
      full: '/assets/Statics/Images/powerStation/full.png',
      half: '/assets/Statics/Images/powerStation/full.png',
      zero: '/assets/Statics/Images/powerStation/broken.png',
    },
    stats: { hp: 35, movementPenalty: 8 },
  },
  fire: {
    name: 'fire',
    displayName: 'Полум’я',
    type: 'fire',
    description: 'Якщо не погасити пожежу, згоріти може увесь корабль!',
    images: {
      small: '/assets/Statics/Images/fire/small.png',
      mid: '/assets/Statics/Images/fire/mid.png',
      big: '/assets/Statics/Images/fire/big.png',
    },
    stats: { movementPenalty: 0 },
  },
  instruments: {
    name: 'instruments',
    displayName: 'Теслярський верстак',
    type: 'chest',
    description: 'На кораблі дві роботи — латати пробоїни й витирати за тими, хто запізнився з молотком.',
    images: { full: '/assets/Statics/Images/instruments/full.png' },
    size: 1.3,
    stats: { movementPenalty: 0 },
  },
  chArmor: {
    name: 'chArmor',
    displayName: 'Стійка з одягом',
    type: 'chest',
    description: 'Стійка з комплектом примітивного захисного одягу.',
    images: {
      full: '/assets/Statics/Images/chArmor/full.png',
      empty: '/assets/Statics/Images/chArmor/empty.png',
    },
    size: 1.1,
    stats: { movementPenalty: 0 },
  },
  chest: {
    name: 'chest',
    displayName: 'Скриня',
    type: 'chest',
    description: 'Скриня з корисними або не дуже речами.',
    images: {
      full: '/assets/Statics/Images/chWeapon/full.png',
      empty: '/assets/Statics/Images/chWeapon/empty.png',
    },
    stats: { movementPenalty: 0 },
  },
  box: {
    name: 'box',
    displayName: 'Ящик',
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
    displayName: 'Ящики',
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
  mine: {
    name: 'mine',
    displayName: 'Міна',
    type: 'mine',
    description:
      'Тиша трюму оманлива: один необережний крок — і вибух накриє все довкола.',
    images: {
      full: '/assets/Statics/Images/mine/full.png',
      zero: '/assets/Statics/Images/mine/full.png',
    },
    size: 0.75,
    stats: {
      hp: 1,
      movementPenalty: 0,
    },
  },
  core: {
    name: 'core',
    displayName: 'Ядро',
    type: 'core',
    description: 'Важке ядро, на якому тліє запал, ось-ось воно вибухне!',
    images: {
      full: '/assets/Statics/Images/dynamite/full.png',
    },
    size: 0.75,
    stats: { hp: 1, movementPenalty: 2 },
  },
  oil: {
    name: 'oil',
    displayName: 'Мазут',
    type: 'oil',
    description:
      'Липка пляма мазуту вкриває палубу — обережно, вона легкозаймиста.',
    images: {
      full: '/assets/Statics/Images/oil/full.png',
    },
    size: 1.15,
    stats: { movementPenalty: 5 },
  },
  barrel: {
    name: 'barrel',
    displayName: 'Бочка',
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
    displayName: 'Сходи',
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
