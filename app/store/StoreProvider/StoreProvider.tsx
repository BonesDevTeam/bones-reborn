'use client'

import { useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { makeStore, rootReducer } from '../store'
import type { StoreProviderProps } from './types'

export default function StoreProvider({ children, initialGame }: StoreProviderProps) {
  const [store] = useState(() => makeStore(initialGame ? { game: initialGame } : undefined))
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      store.replaceReducer(rootReducer)
    }
  }, [store])
  return <Provider store={store}>{children}</Provider>
}
