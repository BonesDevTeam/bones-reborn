import type { GameState } from '../../store/gameSlice/types'

interface CombatRow {
  key: string
  label: string
  image: string
  bot: boolean
  kills: number
  deaths: number
  steps: number | null
  doubloons?: number
}

export default function getCombatStats(game: GameState) {
  const rows = new Map<string, CombatRow>()
  const bySlot = game.players.map(({ controller, data }, index) => {
    const bot = controller === 'ai'
    const key = bot ? `bot-${data.name}` : `player-${index}`
    const existing = rows.get(key)
    const steps = game.steps?.[index] ?? 0
    if (existing) {
      existing.steps = (existing.steps ?? 0) + steps
      return existing
    }
    const row = {
      key, bot, image: data.image,
      label: bot || game.pvpSeat !== undefined ? data.displayName : `${index + 1}. ${data.displayName}`,
      kills: 0, deaths: 0, steps,
      doubloons: bot ? undefined : game.treasure?.scores[index],
    }
    rows.set(key, row)
    return row
  })
  const guns: CombatRow = {
    key: 'cannon', label: 'Гармати', bot: true, image: game.cannonStats?.image ?? '',
    kills: 0, deaths: game.cannonStats?.destroyed ?? 0, steps: null,
  }
  if (game.cannonStats) rows.set(guns.key, guns)
  for (const { victimIndex, killerIndex } of game.fatalities ?? []) {
    const victim = victimIndex === 'cannon' ? guns : bySlot[victimIndex]
    victim.deaths++
    if (killerIndex === 'cannon') guns.kills++
    else if (killerIndex !== null) bySlot[killerIndex].kills++
  }
  return [...rows.values()].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
}
