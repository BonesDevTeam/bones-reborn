import type { GameSetup } from '../components/GameMenu/GameMenu'
import type { GameState } from '../store/gameSlice/types'
import type { FieldConfig } from '../model/Field/types'
import type { ItemData } from '../model/Items/Item/types'
import type { StaticType, StaticData } from '../model/Statics/StaticObject/types'
import getGameResult from '../model/Field/gameResult'

const key = 'bones27.savedGame'
const version = process.env.NEXT_PUBLIC_GAME_VERSION

export interface SavedGame {
  setup: GameSetup
  game: GameState
  config: FieldConfig
  items: [string, ItemData][]
  statics: Partial<Record<StaticType, StaticData>>
}

export function saveGame(snapshot: SavedGame) {
  try {
    localStorage.setItem(key, JSON.stringify({ version, snapshot }))
    return true
  } catch {
    return false
  }
}

export function clearSavedGame() {
  try {
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function loadGame(): { saved?: SavedGame; notice?: string } {
  let raw: string | null
  try {
    raw = localStorage.getItem(key)
  } catch {
    return { notice: 'Браузер заблокував доступ до збережень.' }
  }
  if (!raw) return {}
  try {
    const data = JSON.parse(raw)
    if (data.version !== version) {
      clearSavedGame()
      return { notice: 'Гру оновлено. Збереження попередньої версії несумісне з новою. Почніть нову партію.' }
    }
    const saved: SavedGame = data.snapshot
    const { game, setup, config, items, statics } = saved
    const active = game.players[game.currentPlayerIndex]
    if (active?.controller === 'human' && active.data.lives > 0 && !active.isRespawning &&
        !game.isBusy && !game.flood && !game.pendingCores && !getGameResult(game) &&
        setup.fieldId === config.id && config.grid && game.fieldSize && Array.isArray(game.statics) &&
        Array.isArray(items) && items.every(pair => Array.isArray(pair) && pair.length === 2) && statics) {
      return { saved }
    }
  } catch {
    // A truncated or malformed save must not prevent the menu from opening.
  }
  clearSavedGame()
  return { notice: 'Не вдалося прочитати збереження. Почніть нову партію.' }
}
