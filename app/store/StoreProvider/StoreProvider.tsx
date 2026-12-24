'use client'

import { useEffect, useState } from 'react'
import { Provider } from 'react-redux'
import { createGame, type GameSetup } from '../../game-engine/createGame'
import type { Transition } from '../../game-engine/types'
import { resolveField } from '../../api/fields/[id]/resolveField'
import type { SavedGame } from '../../lib/savedGame'
import type { ShotEffect } from '../../components/EffectLayer/types'
import GameField from '../../components/GameField/GameField'
import { createLocalController } from '../localController'

type Props = { setup: GameSetup; saved?: SavedGame; onMenu: () => void }

export default function StoreProvider({ setup, saved, onMenu }: Props) {
  const [shot, setShot] = useState<ShotEffect | null>(null)
  const [stairs, setStairs] = useState<Transition['stairs']>()
  const [session] = useState(() => {
    try {
      const initial = saved ?? createGame(resolveField(setup.fieldId), setup)
      return { initial, controller: createLocalController(initial, setShot, setStairs) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Не вдалося створити гру.' }
    }
  })
  useEffect(() => session.controller?.start(), [session])
  if (!session.controller) return (
    <div role="alert">{session.error}<button onClick={onMenu}>До меню</button></div>
  )
  return (
    <Provider store={session.controller.store}>
      <GameField mode={setup.mode} saved={session.initial} onMenu={onMenu}
        effect={shot} stairs={stairs} onPause={session.controller.pause} />
    </Provider>
  )
}
