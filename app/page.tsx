'use client'

import { useState } from 'react'
import StoreProvider from './store/StoreProvider/StoreProvider'
import GameField from './components/GameField/GameField'
import GameMenu from './components/GameMenu/GameMenu'
import type { GameSetup } from './components/GameMenu/GameMenu'

export default function Home() {
  const [setup, setSetup] = useState<GameSetup | null>(null)

  return (
    <main className="game-screen">
      {setup ? (
        <StoreProvider>
          <GameField
            mode={setup.mode}
            fieldId={setup.fieldId}
            botCount={setup.botCount}
            turnsBeforeCataclysm={setup.turnsBeforeCataclysm}
            playerNames={setup.playerNames}
            onMenu={() => setSetup(null)}
          />
        </StoreProvider>
      ) : (
        <GameMenu onStart={setSetup} />
      )}
    </main>
  )
}
