import { combineReducers, configureStore } from '@reduxjs/toolkit'
import gameReducer from './gameSlice/gameSlice'

export const rootReducer = combineReducers({ game: gameReducer })

export type RootState = ReturnType<typeof rootReducer>

export const makeStore = (preloadedState?: RootState) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
  })

export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
