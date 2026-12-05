import type { PlayerApiData } from '../../../../model/Player/types'

const mockPlayers: Record<string, PlayerApiData> = {
  sailor: {
    name: 'sailor',
    displayName: 'Матрос',
    image: '/assets/Characters/Images/player/sailor.png',
    stats: {
      movePoints: 10,
    },
    startingInventory: ['pistol'],
  },
  cook: {
    name: 'cook',
    displayName: 'Кухар',
    image: '/assets/Characters/Images/player/cook.png',
    stats: {
      movePoints: 8,
    },
    startingInventory: ['pistol', 'rifle'],
  },
}

export default mockPlayers
