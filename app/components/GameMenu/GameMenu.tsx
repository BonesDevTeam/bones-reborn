'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import MapPreview from '../MapPreview/MapPreview'
import './GameMenu.css'

export interface GameSetup {
  mode: string
  fieldId: string
  botCount: number
}

export default function GameMenu({
  onStart,
}: {
  onStart: (setup: GameSetup) => void
}) {
  const [fieldId, setFieldId] = useState('ship')
  const [mode, setMode] = useState<string | null>(null)
  const [botCount, setBotCount] = useState('8')
  const numericBotCount = Number(botCount)

  const adjustBotCount = (amount: number) => {
    setBotCount((current) => {
      const value = Number(current)
      if (!Number.isInteger(value) || value < 1 || value > 20) return '1'
      return String(Math.max(1, Math.min(20, value + amount)))
    })
  }

  const startGame = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mode === null) return
    onStart({ mode, fieldId, botCount: Number(botCount) })
  }

  return (
    <section
      className={`game-menu${mode === null ? '' : ' game-menu-setup'}`}
      aria-labelledby="game-menu-title"
    >
      <h1 id="game-menu-title" className="game-menu-title">Bones</h1>
      {mode === null ? (
        <div className="game-menu-modes">
          <h2>Вибір режиму</h2>
          <button
            type="button"
            className="game-menu-mode"
            onClick={() => setMode('boarding')}
          >
            <span>Абордаж</span>
          </button>
        </div>
      ) : (
        <form className="game-menu-form" onSubmit={startGame}>
          <MapPreview fieldId={fieldId} />
          <div className="game-menu-settings">
            <h2>Абордаж</h2>
            <label>
              <span>Карта</span>
              <select
                value={fieldId}
                onChange={(event) => setFieldId(event.target.value)}
              >
                <option value="ship">Палуба корсара</option>
                <option value="paw">Лапа</option>
              </select>
            </label>
            <label>
              <span>Кількість ботів</span>
              <div className="game-menu-number-control">
                <button
                  type="button"
                  aria-label="Зменшити кількість ботів"
                  disabled={numericBotCount <= 1}
                  onClick={() => adjustBotCount(-1)}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="20"
                  step="1"
                  required
                  aria-label="Кількість ботів, від 1 до 20"
                  value={botCount}
                  onChange={(event) => setBotCount(event.target.value)}
                />
                <button
                  type="button"
                  aria-label="Збільшити кількість ботів"
                  disabled={numericBotCount >= 20}
                  onClick={() => adjustBotCount(1)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              <span className="game-menu-field-hint">Від 1 до 20</span>
            </label>
            <div className="game-menu-actions">
              <button type="button" onClick={() => setMode(null)}>Назад</button>
              <button type="submit">Почати гру</button>
            </div>
          </div>
        </form>
      )}
    </section>
  )
}
