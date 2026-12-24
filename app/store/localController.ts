import { automatic, play } from '../game-engine/controller'
import type { Transition } from '../game-engine/types'
import type { ShotEffect } from '../components/EffectLayer/types'
import type { GameState } from './gameSlice/types'
import { glide, makeStore, snapshot } from './store'
import { iceGlide } from './iceGlide'
import { saveGame, clearSavedGame, type SavedGame } from '../lib/savedGame'
import { showMessage } from '../lib/messages/messages'
import getGameResult from '../model/Field/gameResult'

export function createLocalController(
  initial: SavedGame,
  show: (effect: ShotEffect | null) => void,
  teleport: (stairs: Transition['stairs']) => void,
) {
  let game = initial.game
  let savedTurn = ''
  let running = false
  let paused = false
  let presenting = false
  let timer: number | undefined
  const store = makeStore(game, command => {
    if (!running || paused || presenting || game.players[game.currentPlayerIndex]?.controller !== 'human') return
    const frame = play(game, command, true)
    if (frame && frame.game !== game) present(frame)
  })

  function saveTurn() {
    if (initial.setup.mode === 'training') return
    if (getGameResult(game)) {
      if (savedTurn !== 'finished' && !clearSavedGame()) showMessage('Не вдалося видалити збереження.', { type: 'error' })
      savedTurn = 'finished'
      return
    }
    const turn = game.turnNumber + '/' + game.currentPlayerIndex
    if (turn === savedTurn) return
    savedTurn = turn
    if (!saveGame({ ...initial, game: { ...game, activeItemIndex: null, cannonWarning: undefined } })) {
      showMessage('Не вдалося зберегти гру в браузері.', { type: 'error' })
    }
  }

  function advance() {
    if (!running || presenting) return
    window.clearTimeout(timer)
    const slot = game.players[game.currentPlayerIndex]
    if (getGameResult(game)) saveTurn()
    if (paused) return
    if (game.slide || slot?.controller === 'ai') {
      timer = window.setTimeout(step, game.slide ? 0 : slot?.rat ? 180 : 125)
    } else step()
  }

  function step() {
    if (!running || paused || presenting) return
    const frame = automatic(game, true)
    if (!frame || frame.game === game) {
      saveTurn()
      return
    }
    present(frame)
  }

  function present(frame: Transition) {
    // Only the engine advances the authoritative state. Playback publishes read-only views.
    const before = game
    game = frame.game
    const { shot, stairs, stages } = frame
    const publish = (state: GameState) => store.dispatch(snapshot(state))
    const preview = (state: GameState) => publish({ ...state, isBusy: true })
    const finish = () => {
      if (!running || !presenting) return
      presenting = false
      show(null)
      publish(game)
      advance()
    }
    const motion = !shot && !stairs && iceGlide(before, game)
    if (motion) {
      presenting = true
      store.dispatch(glide(motion))
      timer = window.setTimeout(finish, motion.duration)
    } else if (shot) {
      presenting = true
      preview(before)
      show({
        ...shot,
        events: shot.events?.map((event, i) => ({
          ...event,
          apply: () => { if (running && stages?.[i]) preview(stages[i]) },
        })),
        onImpact: () => { if (running && !stages?.length) preview(game) },
        onDone: finish,
      })
    } else if (stairs) {
      presenting = true
      preview(game)
      teleport(stairs)
      timer = window.setTimeout(finish, 700)
    } else {
      publish(game)
      advance()
    }
  }

  return {
    store,
    start() {
      running = true
      advance()
      return () => {
        running = false
        window.clearTimeout(timer)
      }
    },
    pause(value: boolean) {
      paused = value
      if (!paused) advance()
    },
  }
}
