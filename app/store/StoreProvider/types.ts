import type { ReactNode } from 'react'
import type { GameState } from '../gameSlice/types'

export interface StoreProviderProps {
  initialGame?: GameState
  children: ReactNode
}
