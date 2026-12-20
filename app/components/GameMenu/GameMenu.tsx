'use client'

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import MapPreview from '../MapPreview/MapPreview'
import { loadGame, type SavedGame } from '../../lib/savedGame'
import { MAX_SAILORS } from '../../model/Field/limits'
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
  { id: 'gunDeck', label: 'Гарматна палуба' },
  { id: 'bastion', label: 'Останній бастіон' },
  { id: 'flagship', label: 'Флагман · 36 × 24' },
  { id: 'iceRun', label: 'Крижаний дрейф' },
  { id: 'random', label: 'Випадкова карта' },
]

const RAT_MAP_OPTIONS = [
  { id: 'rats', label: 'Щурячий трюм' },
  { id: 'narrows', label: 'Вузькі лазівки' },
  { id: 'smugglers', label: 'Контрабандні ходи' },
  { id: 'ratBastion', label: 'Останній бастіон' },
  { id: 'ratFlagship', label: 'Флагман · 36 × 24' },
]

const SURVIVAL_MAP_OPTIONS = [
  { id: 'breakwater', label: 'Хвилеріз' },
  { id: 'locks', label: 'Затоплені шлюзи' },
  { id: 'whirlpool', label: 'Вир' },
  { id: 'stormFlagship', label: 'Флагман · 36 × 24' },
]

function modeName(mode: string) {
  if (mode === 'survival') return 'Непотоплюваний'
  return mode === 'rats' ? 'Щурячий забіг' : 'Абордаж'
}

export interface GameSetup {
  frigates?: boolean
  mode: string
  fieldId: string
  botCount: number
  turnsBeforeCataclysm: number
  playerNames: (string | null)[]
}

export default function GameMenu({
  onStart,
}: {
  onStart: (setup: GameSetup, saved?: SavedGame) => void
}) {
  const [{ saved, notice }, setResume] = useState<ReturnType<typeof loadGame>>({})
  useEffect(() => {
    const resume = loadGame()
    if (resume.saved || resume.notice) setResume(resume)
  }, [])
  const [fieldId, setFieldId] = useState('ship')
  const [layoutSeed, setLayoutSeed] = useState(0)
  const [mode, setMode] = useState<string | null>(null)
  const [boardingBots, setBoardingBots] = useState('10')
  const [ratModeSailors, setRatModeSailors] = useState('8')
  const [nestCount, setNestCount] = useState('3')
  const [ratMapIndex, setRatMapIndex] = useState(0)
  const rats = mode === 'rats'
  const survival = mode === 'survival'
  const [frigates, setFrigates] = useState(true)
  const [survivalMap, setSurvivalMap] = useState(0)
  const [survivalBots, setSurvivalBots] = useState('0')
  const [survivalInterval, setSurvivalInterval] = useState('3')
  const botCount = survival ? survivalBots : rats ? ratModeSailors : boardingBots
  const setBotCount = survival ? setSurvivalBots : rats ? setRatModeSailors : setBoardingBots
  const [turns, setTurns] = useState(String(DEFAULT_TURNS_BEFORE_CATACLYSM))
  const [characters, setCharacters] = useState<CharacterOption[]>([])
  const [characterError, setCharacterError] = useState<string | null>(null)
  const [playerNames, setPlayerNames] = useState<PlayerChoice[]>([
    RANDOM_PLAYER,
    RANDOM_PLAYER,
    RANDOM_PLAYER,
    RANDOM_PLAYER,
  ])
  const numericBotCount = Number(botCount)
  const minBots = rats || survival ? 0 : 1
  const setting = survival ? survivalInterval : rats ? nestCount : turns
  const setSetting = survival ? setSurvivalInterval : rats ? setNestCount : setTurns
  const settingLabel = rats ? 'Щурячі гнізда' : 'Ходів між катаклізмами'
  const layoutId = survival ? SURVIVAL_MAP_OPTIONS[survivalMap].id : rats
    ? RAT_MAP_OPTIONS[ratMapIndex].id
    : fieldId === 'random'
    ? `random-${layoutSeed}-${Math.max(1, Math.min(MAX_SAILORS, Math.floor(numericBotCount) || 1))}`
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
      if (!Number.isInteger(value) || value < minBots || value > MAX_SAILORS) return String(minBots)
      return String(Math.max(minBots, Math.min(MAX_SAILORS, value + amount)))
    })
  }

  const adjustMap = (amount: number) => {
    if (survival) {
      const count = SURVIVAL_MAP_OPTIONS.length
      setSurvivalMap(current => (current + amount + count) % count)
      return
    }
    if (rats) {
      setRatMapIndex(current => (current + amount + RAT_MAP_OPTIONS.length) % RAT_MAP_OPTIONS.length)
      return
    }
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
      fieldId: rats
        ? `${layoutId}-${crypto.getRandomValues(new Uint32Array(1))[0]}-${Number(nestCount)}`
        : layoutId,
      botCount: Number(botCount),
      turnsBeforeCataclysm: Number(survival ? survivalInterval : turns),
      frigates: survival && frigates,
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
          {notice && <div role="alert">{notice}</div>}
          {saved && (
            <button type="button" className="game-menu-continue"
              onClick={() => onStart(saved.setup, saved)}>
              <strong>Продовжити гру</strong>
              <span>{modeName(saved.setup.mode)} · Хід {saved.game.turnNumber} · Гравець {saved.game.currentPlayerIndex + 1}</span>
            </button>
          )}
          <h2>Вибір режиму</h2>
          <button type="button" className="game-menu-continue game-menu-training"
            onClick={() => onStart({
              mode: 'training', fieldId: 'training', playerNames: ['sailor'],
              botCount: 1, turnsBeforeCataclysm: 0,
            })}>
            <strong>Навчання</strong>
          </button>
          <button
            type="button"
            className="game-menu-mode"
            onClick={() => setMode('boarding')}
          >
            <span>Абордаж</span>
          </button>
          <button
            type="button"
            className="game-menu-mode game-menu-rats"
            onClick={() => setMode('rats')}
          >
            <span>Щурячий забіг</span>
          </button>
          <button type="button" className="game-menu-mode game-menu-survival"
            onClick={() => setMode('survival')}>
            <span>Непотоплюваний</span>
          </button>
        </div>
      ) : (
        <form className="game-menu-form" onSubmit={startGame}>
          <div className="game-menu-map-section">
            <h2 className="game-menu-mode-title">{modeName(mode)}</h2>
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
                {survival ? SURVIVAL_MAP_OPTIONS[survivalMap].label :
                  rats ? RAT_MAP_OPTIONS[ratMapIndex].label : selectedMap?.label ?? MAP_OPTIONS[0].label}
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
              <span>{rats || survival ? "П’яні матроси" : 'Ворожа команда'}</span>
              <div className="game-menu-number-control">
                <button
                  type="button"
                  aria-label={rats ? 'Зменшити кількість матросів' : 'Зменшити ворожу команду'}
                  disabled={numericBotCount <= minBots}
                  onClick={() => adjustBotCount(-1)}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={minBots}
                  max={MAX_SAILORS}
                  step="1"
                  required
                  aria-label={`${rats ? 'П’яні матроси' : 'Ворожа команда'}, від ${minBots} до ${MAX_SAILORS}`}
                  value={botCount}
                  onChange={(event) => setBotCount(event.target.value)}
                />
                <button
                  type="button"
                  aria-label={rats ? 'Збільшити кількість матросів' : 'Збільшити ворожу команду'}
                  disabled={numericBotCount >= MAX_SAILORS}
                  onClick={() => adjustBotCount(1)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              <span className="game-menu-field-hint">Від {minBots} до {MAX_SAILORS}</span>
            </label>
            <label>
              <span>{settingLabel}</span>
              <div className="game-menu-number-control">
                <button
                  type="button"
                  aria-label={`Зменшити — ${settingLabel}`}
                  disabled={Number(setting) <= 1}
                  onClick={() => setSetting(String(Math.max(1, Math.floor(Number(setting)) - 1)))}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  required
                  max={rats ? 10 : undefined}
                  aria-label={settingLabel}
                  value={setting}
                  onChange={(event) => setSetting(event.target.value)}
                />
                <button
                  type="button"
                  aria-label={`Збільшити — ${settingLabel}`}
                  disabled={rats && Number(setting) >= 10}
                  onClick={() => setSetting(String(Math.max(1, Math.floor(Number(setting)) + 1)))}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
              {rats && <span className="game-menu-field-hint">Від 1 до 10</span>}
            </label>
            {survival && <label className="game-menu-frigates">
              <input type="checkbox" checked={frigates} onChange={event => setFrigates(event.target.checked)} />
              <span>Обстріл фрегатами</span>
            </label>}
            <p>{survival
              ? 'Беріть молотки з верстаків і залатайте всі пробоїни. Збережіть хоча б одну електростанцію. ' +
                (frigates ? 'Під час кожного катаклізму корабель натрапить на рифи або потрапить під обстріл нового фрегата.'
                  : 'Кожен катаклізм пробиватиме ще одну діру в днищі.')
              : rats
              ? 'Знищте гнізда й гармати та здолайте всіх щурів і ворожих матросів, доки щури не винесли 5 скринь.'
              : 'Здолайте всіх ворожих матросів, знищте гармати й збережіть хоча б одну електростанцію, якщо вони є на карті. Через кожен заданий проміжок часу по вас відкриє вогонь новий фрегат або рифи проб’ють днище. Обстріли й затоплення тривають до кінця бою.'}</p>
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
            {saved && <small>Нова партія замінить поточне збереження.</small>}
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
