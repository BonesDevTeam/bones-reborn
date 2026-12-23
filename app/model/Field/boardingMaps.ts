export const MAP_OPTIONS = [
  { id: 'ship', label: 'Палуба корсара' },
  { id: 'paw', label: 'Лапа' },
  { id: 'center', label: 'Центр' },
  { id: 'fourTides', label: 'Чотири припливи' },
  { id: 'gunDeck', label: 'Гарматна палуба' },
  { id: 'bastion', label: 'Останній бастіон' },
  { id: 'flagship', label: 'Флагман · 36 × 24' },
  { id: 'iceRun', label: 'Крижаний дрейф' },
  { id: 'random', label: 'Випадкова карта' },
]

export const RAT_MAP_OPTIONS = [
  { id: 'rats', label: 'Щурячий трюм' },
  { id: 'narrows', label: 'Вузькі лазівки' },
  { id: 'smugglers', label: 'Контрабандні ходи' },
  { id: 'ratBastion', label: 'Останній бастіон' },
  { id: 'ratFlagship', label: 'Флагман · 36 × 24' },
]

export const SURVIVAL_MAP_OPTIONS = [
  { id: 'breakwater', label: 'Хвилеріз' },
  { id: 'locks', label: 'Затоплені шлюзи' },
  { id: 'whirlpool', label: 'Вир' },
  { id: 'stormFlagship', label: 'Флагман · 36 × 24' },
]

export const PVP_MAP_OPTIONS = [
  ...MAP_OPTIONS,
  ...RAT_MAP_OPTIONS.map(map => ({ ...map, label: map.label + ' · Щури' })),
  ...SURVIVAL_MAP_OPTIONS.map(map => ({ ...map, label: map.label + ' · Потоп' })),
]
