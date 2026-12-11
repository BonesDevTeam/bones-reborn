'use client'

import { useState } from 'react'
import GameField from './components/GameField/GameField'
import GameMenu from './components/GameMenu/GameMenu'
import type { GameSetup } from './components/GameMenu/GameMenu'

export default function Home() {
  const [setup, setSetup] = useState<GameSetup | null>(null)

  return (
    <main className="game-screen">
      {setup ? (
        <GameField
          mode={setup.mode}
          fieldId={setup.fieldId}
          botCount={setup.botCount}
          playerNames={setup.playerNames}
        />
      ) : (
        <GameMenu onStart={setSetup} />
      )}
    </main>
  )
}
