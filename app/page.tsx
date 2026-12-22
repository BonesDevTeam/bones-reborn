'use client'

import { useState } from 'react'
import StoreProvider from './store/StoreProvider/StoreProvider'
import GameField from './components/GameField/GameField'
import GameMenu from './components/GameMenu/GameMenu'
import OnlineGame from './components/OnlineGame/OnlineGame'
import type { GameSetup } from './components/GameMenu/GameMenu'
import type { SavedGame } from './lib/savedGame'

export default function Home() {
  const [session, setSession] = useState<{ setup: GameSetup; saved?: SavedGame } | null>(null)

  return (
    <main className="game-screen">
      {session?.setup.mode === 'pvp' ? (
        <OnlineGame onMenu={() => setSession(null)} />
      ) : session ? (
        <StoreProvider initialGame={session.saved?.game}>
          <GameField
            {...session.setup}
            saved={session.saved}
            onMenu={() => setSession(null)}
          />
        </StoreProvider>
      ) : (
        <GameMenu onStart={(setup, saved) => setSession({ setup, saved })} />
      )}
    </main>
  )
}
