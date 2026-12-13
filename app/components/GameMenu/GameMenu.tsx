'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import MapPreview from '../MapPreview/MapPreview'
import { DEFAULT_TURNS_BEFORE_CATACLYSM } from '../../model/Statics/Core/bombardment'
import fetchJson from '../../lib/fetchJson/fetchJson'
import randomElement from '../../lib/randomElement/randomElement'
import type { PlayerApiData } from '../../model/Characters/Player/types'
import './GameMenu.css'

type CharacterOption = Pick<PlayerApiData, 'name' | 'displayName' | 'image'>

const RANDOM_PLAYER = Symbol('random-player')
type PlayerChoice = string | typeof RANDOM_PLAYER | null

const MAP_OPTIONS = [
  { id: 'ship', label: 'Палуба корсара' },
  { id: 'paw', label: 'Лапа' },
  { id: 'center', label: 'Центр' },
  { id: 'fourTides', label: 'Чотири припливи' },
  { id: 'random', label: 'Випадкова карта' },
]

export interface GameSetup {
  mode: string
  fieldId: string
  botCount: number
  turnsBeforeCataclysm: number
  playerNames: (string | null)[]
}

export default function GameMenu({
  onStart,
}: {
  onStart: (setup: GameSetup) => void
}) {
  const [fieldId, setFieldId] = useState('ship')
  const [layoutSeed, setLayoutSeed] = useState(0)
  const [mode, setMode] = useState<string | null>(null)
  const [botCount, setBotCount] = useState('8')
  const [turns, setTurns] = useState(String(DEFAULT_TURNS_BEFORE_CATACLYSM))
  const [characters, setCharacters] = useState<CharacterOption[]>([])
  const [characterError, setCharacterError] = useState<string | null>(null)
  const [playerNames, setPlayerNames] = useState<PlayerChoice[]>([
    'sailor',
    'cook',
    null,
    null,
  ])
  const numericBotCount = Number(botCount)
  const minBots = 1
  const layoutId = fieldId === 'random'
    ? `random-${layoutSeed}-${Math.max(1, Math.min(20, Math.floor(numericBotCount) || 1))}`
    : fieldId

  useEffect(() => {
    const controller = new AbortController()

    fetchJson<CharacterOption[]>('/api/characters/players', controller.signal)
      .then(setCharacters)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return
        setCharacterError(
          error instanceof Error
            ? error.message
            : 'Не вдалося завантажити персонажів.',
        )
      })

    return () => controller.abort()
  }, [])

  const adjustBotCount = (amount: number) => {
    setBotCount((current) => {
      const value = Number(current)
      if (!Number.isInteger(value) || value < minBots || value > 20) return String(minBots)
      return String(Math.max(minBots, Math.min(20, value + amount)))
    })
  }

  const adjustMap = (amount: number) => {
    const currentIndex = MAP_OPTIONS.findIndex(({ id }) => id === fieldId)
    const nextIndex =
      (currentIndex + amount + MAP_OPTIONS.length) % MAP_OPTIONS.length
    const nextId = MAP_OPTIONS[nextIndex].id
    if (nextId === 'random') setLayoutSeed(crypto.getRandomValues(new Uint32Array(1))[0])
    setFieldId(nextId)
  }
  const selectedMap = MAP_OPTIONS.find(({ id }) => id === fieldId)

  const adjustPlayer = (slotIndex: number, amount: number) => {
    if (!characters.length) return

    const choices: PlayerChoice[] = [
      null,
      RANDOM_PLAYER,
      ...characters.map(({ name }) => name),
    ]
    const currentIndex = choices.indexOf(playerNames[slotIndex] ?? null)
    const nextIndex =
      (currentIndex + amount + choices.length) % choices.length
    const nextName = choices[nextIndex]

    setPlayerNames((current) =>
      current.map((name, index) =>
        index === slotIndex ? nextName ?? null : name,
      ),
    )
  }

  const startGame = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mode === null || !playerNames.some(Boolean) || characters.length === 0) {
      return
    }
    onStart({
      mode,
      fieldId: layoutId,
      botCount: Number(botCount),
      turnsBeforeCataclysm: Number(turns),
      playerNames: playerNames.map((name) => {
        if (name !== RANDOM_PLAYER) return name
        const character = randomElement(characters)
        if (!character) throw new Error('Немає персонажів для випадкового вибору.')
        return character.name
      }),
    })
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
          <div className="game-menu-map-section">
            <h2 className="game-menu-mode-title">Абордаж</h2>
            <MapPreview fieldId={layoutId} />
            <div className="game-menu-map-control" role="group" aria-label="Вибір карти">
              <button
                type="button"
                className="game-menu-arrow-button"
                aria-label="Попередня карта"
                onClick={() => adjustMap(-1)}
              >
                <span aria-hidden="true">←</span>
              </button>
              <span className="game-menu-map-name" aria-live="polite">
                {selectedMap?.label ?? MAP_OPTIONS[0].label}
              </span>
              <button
                type="button"
                className="game-menu-arrow-button"
                aria-label="Наступна карта"
                onClick={() => adjustMap(1)}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
          <div className="game-menu-settings">
            <label>
              <span>Ворожа команда</span>
              <div className="game-menu-number-control">
                <button
                  type="button"
                  aria-label="Зменшити ворожу команду"
                  disabled={numericBotCount <= minBots}
                  onClick={() => adjustBotCount(-1)}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={minBots}
                  max="20"
                  step="1"
                  required
                  aria-label={`Ворожа команда, від ${minBots} до 20`}
                  value={botCount}
                  onChange={(event) => setBotCount(event.target.value)}
                />
                <button
                  type="button"
                  aria-label="Збільшити ворожу команду"
                  disabled={numericBotCount >= 20}
                  onClick={() => adjustBotCount(1)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              <span className="game-menu-field-hint">Від 1 до 20</span>
            </label>
            <label>
              <span>Ходів до катаклізму</span>
              <div className="game-menu-number-control">
                <button
                  type="button"
                  aria-label="Зменшити кількість ходів до катаклізму"
                  disabled={Number(turns) <= 1}
                  onClick={() => setTurns(String(Math.max(1, Math.floor(Number(turns)) - 1)))}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  aria-label="Ходів до катаклізму"
                  value={turns}
                  onChange={(event) => setTurns(event.target.value)}
                />
                <button
                  type="button"
                  aria-label="Збільшити кількість ходів до катаклізму"
                  onClick={() => setTurns(String(Math.max(1, Math.floor(Number(turns)) + 1)))}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
            </label>
          </div>
          <section className="game-menu-players" aria-labelledby="team-two-title">
            <h2 id="team-two-title">Команда</h2>
            <div className="game-menu-player-grid">
              {playerNames.map((playerName, index) => {
                const character = characters.find(
                  ({ name }) => name === playerName,
                )
                return (
                  <div className="game-menu-player-slot" key={index}>
                    <span className="game-menu-player-name">
                      Гравець {index + 1}
                    </span>
                    <span className="game-menu-player-image">
                      {character ? (
                        <img src={character.image} alt="" draggable={false} />
                      ) : (
                        <span aria-hidden="true">
                          {playerName === RANDOM_PLAYER ? '?' : '—'}
                        </span>
                      )}
                    </span>
                    <span className="game-menu-player-choice">
                      <button
                        type="button"
                        className="game-menu-arrow-button"
                        aria-label={`Попередній персонаж для гравця ${index + 1}`}
                        disabled={characters.length === 0}
                        onClick={() => adjustPlayer(index, -1)}
                      >
                        <span aria-hidden="true">←</span>
                      </button>
                      <span>
                        {playerName === RANDOM_PLAYER
                          ? 'Випадковий'
                          : character?.displayName ?? 'Не грає'}
                      </span>
                      <button
                        type="button"
                        className="game-menu-arrow-button"
                        aria-label={`Наступний персонаж для гравця ${index + 1}`}
                        disabled={characters.length === 0}
                        onClick={() => adjustPlayer(index, 1)}
                      >
                        <span aria-hidden="true">→</span>
                      </button>
                    </span>
                  </div>
                )
              })}
            </div>
            {characterError && (
              <p className="game-menu-error" role="alert">
                {characterError}
              </p>
            )}
            {!characterError && characters.length === 0 && (
              <p className="game-menu-field-hint">Завантаження персонажів…</p>
            )}
            {!playerNames.some(Boolean) && (
              <p className="game-menu-field-hint">
                Щоб почати гру, оберіть хоча б одного персонажа.
              </p>
            )}
          </section>
          <div className="game-menu-actions">
            <button type="button" onClick={() => setMode(null)}>Назад</button>
            <button
              type="submit"
              disabled={
                characters.length === 0 || !playerNames.some(Boolean)
              }
            >
              Почати гру
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
