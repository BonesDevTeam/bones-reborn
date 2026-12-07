import type { PlayerApiData } from '../../../../model/Characters/Player/types'

const mockPlayers: Record<string, PlayerApiData> = {
  sailor: {
    name: 'sailor',
    displayName: 'Матрос',
    description:
      'Молодший член екіпажу, озброєний пістолетом, особливо небезпечним лише на близькій відстані.',
    image: '/assets/Characters/Images/player/sailor.png',
    stats: {
      movePoints: 8,
    },
    startingInventory: ['pistol', 'medkit', 'mineInstaller'],
  },
  cook: {
    name: 'cook',
    displayName: 'Кухар',
    description:
      'Завжди носить із собою тесак і смажене м’ясо для перекусу, щоб відновити кілька очок руху.',
    image: '/assets/Characters/Images/player/cook.png',
    stats: {
      movePoints: 10,
    },
    startingInventory: ['rifle', 'cleaver', 'medkit', 'mineInstaller'],
  },
}

export default mockPlayers
