import { configureStore, createAction, type Middleware } from '@reduxjs/toolkit'
import type { Command } from '../game-engine/types'
import type { GameState } from './gameSlice/types'
import type { IceGlide } from './iceGlide'

export const issue = createAction<Command>('controller/command')
export const snapshot = createAction<GameState>('controller/snapshot')
export const glide = createAction<IceGlide>('viewer/glide')
type ViewState = { game: GameState; glide?: IceGlide }

export function makeStore(game: GameState, send: (command: Command) => void) {
  const commands: Middleware = () => next => action => {
    if (!issue.match(action)) return next(action)
    send(action.payload)
    return action
  }
  return configureStore({
    reducer: (state: ViewState = { game }, action): ViewState => {
      if (snapshot.match(action)) return { game: action.payload }
      if (glide.match(action)) return { game: { ...state.game, isBusy: true }, glide: action.payload }
      return state
    },
    middleware: defaults => defaults().concat(commands),
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']
