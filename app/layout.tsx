import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import './globals.css'
import StoreProvider from './store/StoreProvider/StoreProvider'

export const metadata: Metadata = {
  title: 'Bones',
  description: 'Ігрове поле Bones',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk">
      <body>
        <StoreProvider>{children}</StoreProvider>
        <span
          className="game-version"
          aria-label={`Версія гри ${process.env.NEXT_PUBLIC_GAME_VERSION}`}
        >
          {process.env.NEXT_PUBLIC_GAME_VERSION}
        </span>
      </body>
    </html>
  )
}
