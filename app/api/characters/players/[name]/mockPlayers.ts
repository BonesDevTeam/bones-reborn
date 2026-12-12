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
    startingInventory: ['pistol'], // Temporary for oil tanker testing.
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
      movePoints: 8,
    },
    startingInventory: ['map'],
  },
}

export default mockPlayers
