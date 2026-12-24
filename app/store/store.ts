import { configureStore, createAction, type Middleware } from '@reduxjs/toolkit'
import type { Command } from '../game-engine/types'
import type { GameState } from './gameSlice/types'

export const issue = createAction<Command>('controller/command')
export const snapshot = createAction<GameState>('controller/snapshot')

export function makeStore(game: GameState, send: (command: Command) => void) {
  const commands: Middleware = () => next => action => {
    if (!issue.match(action)) return next(action)
    send(action.payload)
    return action
  }
  return configureStore({
    reducer: (state = { game }, action) => snapshot.match(action) ? { game: action.payload } : state,
    middleware: defaults => defaults().concat(commands),
  })
}

export type AppStore = ReturnType<typeof makeStore>
export type RootState = ReturnType<AppStore['getState']>
export type AppDispatch = AppStore['dispatch']
