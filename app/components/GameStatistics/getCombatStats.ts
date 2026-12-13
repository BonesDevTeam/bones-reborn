import type { GameState } from '../../store/gameSlice/types'

interface CombatRow {
  key: string
  label: string
  image: string
  bot: boolean
  kills: number
  deaths: number
}

export default function getCombatStats(game: GameState) {
  const rows = new Map<string, CombatRow>()
  const bySlot = game.players.map(({ controller, data }, index) => {
    const bot = controller === 'ai'
    const key = bot ? `bot-${data.name}` : `player-${index}`
    const existing = rows.get(key)
    if (existing) return existing
    const row = {
      key, bot, image: data.image,
      label: bot ? data.displayName : `${index + 1}. ${data.displayName}`,
      kills: 0, deaths: 0,
    }
    rows.set(key, row)
    return row
  })
  for (const { victimIndex, killerIndex } of game.fatalities ?? []) {
    bySlot[victimIndex].deaths++
    if (killerIndex !== null) bySlot[killerIndex].kills++
  }
  return [...rows.values()].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
}
