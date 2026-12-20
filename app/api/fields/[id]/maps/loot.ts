import mockItems from '../../../items/[name]/mockItems'

export const possibleItems = Object.values(mockItems)
  .filter(item => item.type !== 'armor' && item.stats.chargesPerGame !== undefined)
  .map(item => item.name)
