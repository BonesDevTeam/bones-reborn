import type { PlayerApiData } from '../../../../model/Characters/Player/types'

const mockPlayers: Record<string, PlayerApiData> = {
  gunner: {
    name: 'gunner',
    displayName: 'Канонір',
    description: 'Корабельний артилерист. Перед його "Дробакою" точно не встоїш на місці.',
    image: '/assets/Characters/Images/player/gunnerDefault.png',
    stats: { movePoints: 16 },
    startingInventory: ['rocketLauncher'],
  },
  pyromaniac: {
    name: 'pyromaniac',
    displayName: 'Піроман',
    description: 'Як і навіщо цей любитель вогню пробрався на корабель — досі загадка. Полюбляє підпалювати все навколо.',
    image: '/assets/Characters/Images/player/fireManDefault.png',
    stats: { movePoints: 12 },
    startingInventory: ['matches', 'oilTanker'],
  },
  sailor: {
    name: 'sailor',
    displayName: 'Матрос',
    description:
      'Молодший член екіпажу, озброєний пістолетом, особливо небезпечним лише на близькій відстані.',
    image: '/assets/Characters/Images/player/sailor.png',
    stats: {
      movePoints: 8,
    },
    startingInventory: ['pistol'],
  },
  cook: {
    name: 'cook',
    displayName: 'Кухар',
    description:
      'Завжди носить із собою тесак і смажену курку — найкращий кухарський аргумент у будь-якій суперечці.',
    image: '/assets/Characters/Images/player/cook.png',
    stats: {
      movePoints: 10,
    },
    startingInventory: ['cleaver', 'chicken'],
  },
  cartographer: {
    name: 'cartographer',
    displayName: 'Картограф',
    description:
      'Мандрує з мапою, що допомагає миттєво прокласти шлях крізь перешкоди.',
    image: '/assets/Characters/Images/player/cartographerDefault.png',
    stats: {
      movePoints: 14,
    },
    startingInventory: ['map'],
  },
}

export default mockPlayers
