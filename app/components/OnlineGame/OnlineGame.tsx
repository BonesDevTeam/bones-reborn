'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { configureStore, createAction, type Middleware } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import GameField from '../GameField/GameField'
import type { SavedGame } from '../../lib/savedGame'
import type { GameState } from '../../store/gameSlice/types'
import type { ShotEffect } from '../EffectLayer/types'
import { MAX_SAILORS } from '../../model/Field/limits'
import { MAP_OPTIONS } from '../../model/Field/boardingMaps'
import MapEditor, { CustomBoard } from './MapEditor'
import { blankMap, validMap } from '../../model/Field/customMap'
import MapPreview from '../MapPreview/MapPreview'
import { stationsLost } from '../../model/Field/gameResult'
import { openChest, equipArmor, discardItem, useHealingItem, movePlayer, selectItem, endTurn, useMapTeleport, useMovementRestorer } from '../../store/gameSlice/gameSlice'
import './OnlineGame.css'

type Settings = { fieldId: string; botCount: number; turnsBeforeCataclysm: number; seed: number; layout?: string }
type Shot = Omit<ShotEffect, 'onImpact' | 'onDone'>
type Ticket = { code: string; token: string }
type Character = { name: string; displayName: string; image: string; points: number; equipment: string[] }
type Changes = Partial<Pick<GameState, 'currentPlayerIndex' | 'turnNumber' | 'itemsUsed' | 'steps' |
  'fatalities' | 'activeItemIndex' | 'isBusy' | 'cataclysms' | 'waterGenerated' | 'cannonStats' | 'cannonWarning'>> & {
  players?: [number, GameState['players'][number]][]
  statics?: [number, GameState['statics'][number]][]
  allStatics?: GameState['statics']
}
function mergeChanges(previous: GameState, changes: Changes): GameState {
  const { players, statics, allStatics, ...values } = changes
  const result = { ...previous, ...values }
  if (allStatics) result.statics = allStatics
  if (players) {
    result.players = previous.players.slice()
    for (const [i, player] of players) result.players[i] = player
  }
  if (statics) {
    result.statics = previous.statics.slice()
    for (const [i, slot] of statics) result.statics[i] = slot
  }
  return result
}
type Packet =
  | { type: 'welcome'; code: string; token: string; classes: Character[] }
  | { type: 'state'; names: string[]; settings: Settings; setup?: Omit<SavedGame, 'game'>; seat: number; members: boolean[]; choices: (string | null)[]; remaining: number; reserve: number; revision: number; game?: GameState; changes?: Changes; shot?: Shot }
  | { type: 'error' | 'closed'; message: string }

const snapshot = createAction<GameState>('pvp/snapshot')
const ticketKey = 'bones27.pvp'

function arenaStore(game: GameState, send: (command: object) => void) {
  // Only the server can change the arena. Never forward arbitrary Redux payloads.
  const commands: Middleware = () => next => action => {
    if (movePlayer.match(action)) send({ op: 'move', ...action.payload.delta })
    else if (useMapTeleport.match(action)) send({ op: 'teleport', ...action.payload.delta })
    else if (useMovementRestorer.match(action)) send({ op: 'restore', index: action.payload })
    else if (openChest.match(action)) send({ op: 'chest', ...action.payload.position })
    else if (equipArmor.match(action)) send({ op: 'equip', index: action.payload })
    else if (discardItem.match(action)) send({ op: 'discard', index: action.payload })
    else if (useHealingItem.match(action)) send({ op: 'heal', part: action.payload })
    else if (selectItem.match(action)) send({ op: 'select', index: action.payload })
    else if (endTurn.match(action)) send({ op: 'end' })
    else return next(action)
    return action
  }
  return configureStore({
    reducer: (state = { game }, action) => snapshot.match(action) ? { game: action.payload } : state,
    middleware: defaults => defaults().concat(commands),
  })
}

function RoomNumber({ label, value, max, disabled, onChange }: {
  label: string; value: number; max?: number; disabled: boolean; onChange: (n: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const number = Number(draft ?? value)
  function update(n: number) {
    if (Number.isSafeInteger(n) && n >= 0 && n <= (max ?? Number.MAX_SAFE_INTEGER)) onChange(n)
  }
  return (
    <label>
      <span>{label}</span>
      <div className="game-menu-number-control">
        <button type="button" aria-label={'Зменшити — ' + label} disabled={disabled || number <= 0}
          onClick={() => update(number - 1)}>−</button>
        <input type="number" inputMode="numeric" min={0} max={max} step={1} disabled={disabled}
          aria-label={label} value={draft ?? value}
          onChange={e => {
            setDraft(e.target.value)
            update(e.target.valueAsNumber)
          }}
          onBlur={() => setDraft(null)} />
        <button type="button" aria-label={'Збільшити — ' + label} disabled={disabled || number >= (max ?? Number.MAX_SAFE_INTEGER)}
          onClick={() => update(number + 1)}>+</button>
      </div>
      <span className="game-menu-field-hint">
        {max !== undefined ? `Від 0 до ${max}` : '0 — без катаклізмів'}
      </span>
    </label>
  )
}

function RoomCode({ code }: { code: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (status === 'idle') return
    const timer = window.setTimeout(() => setStatus('idle'), 2500)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="pvp-room-code">
      <strong className="pvp-code">{code}</strong>
      <button type="button" className="game-menu-arrow-button" onClick={copyCode}
        aria-label="Скопіювати код кімнати" title="Скопіювати код кімнати">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {status === 'copied' ? <path stroke="#79efbd" d="m4 12 5 5L20 6" /> : <>
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
          </>}
        </svg>
      </button>
      <span role="status">{status === 'failed' ? 'Не вдалося скопіювати. Виділіть код вручну.'
        : status === 'copied' ? 'Код скопійовано' : ''}</span>
    </div>
  )
}

function formatTime(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function Clock({ deadline, reserve }: { deadline: number; reserve: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])
  const remaining = Math.max(0, deadline - now)
  const base = Math.max(0, remaining - reserve)
  return <span className="pvp-clock">
    Хід {formatTime(base)} · <span className={base === 0 ? 'reserve-active' : undefined}>
      Резерв {formatTime(Math.min(remaining, reserve))}
    </span>
  </span>
}

export default function OnlineGame({ onMenu }: { onMenu: () => void }) {
  const socket = useRef<WebSocket | null>(null)
  const ticket = useRef<Ticket | null>(null)
  const setup = useRef<Omit<SavedGame, 'game'> | null>(null)
  const revision = useRef(0)
  const pending = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const arena = useRef<ReturnType<typeof arenaStore> | null>(null)
  const [initial, setInitial] = useState<SavedGame | null>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'connecting' | 'room' | 'closed'>('idle')
  const [notice, setNotice] = useState('')
  const [room, setRoom] = useState<Extract<Packet, { type: 'state' }> | null>(null)
  const [deadline, setDeadline] = useState(0)
  const [classes, setClasses] = useState<Character[]>([])
  const [shots, setShots] = useState<Shot[]>([])
  const finishShot = useCallback(() => setShots(queue => queue.slice(1)), [])

  function remember(value: Ticket | null) {
    ticket.current = value
    try {
      if (value) sessionStorage.setItem(ticketKey, JSON.stringify(value))
      else sessionStorage.removeItem(ticketKey)
    } catch { /* In-memory reconnect still works. */ }
  }

  function command(data: object) {
    const ws = socket.current
    if (!ws || ws.readyState !== WebSocket.OPEN || pending.current) return
    pending.current = true
    ws.send(JSON.stringify({ type: 'action', revision: revision.current, ...data }))
  }

  function connect(request: object) {
    setNotice('')
    setStatus('connecting')
    let ws: WebSocket
    try {
      const url = process.env.NEXT_PUBLIC_BONES_WS_URL ||
        (location.protocol === 'https:' ? 'wss://' + location.host + '/ws' : 'ws://' + location.hostname + ':8080/ws')
      ws = new WebSocket(url)
    } catch {
      setStatus('idle')
      setNotice('Перевірте адресу сервера PvP.')
      return
    }
    socket.current = ws
    let accepted = false
    ws.onopen = () => ws.send(JSON.stringify(request))
    function incompatibleRoom() {
      remember(null)
      socket.current = null
      setRoom(null)
      setStatus(arena.current ? 'closed' : 'idle')
      setNotice('Версії PvP-клієнта й сервера несумісні. Оновіть сервер і перезавантажте сторінку.')
      if (ws.readyState === WebSocket.OPEN) ws.send('{"type":"leave"}')
      ws.close()
    }
    ws.onmessage = event => {
      if (socket.current !== ws) return
      const packet: Packet = JSON.parse(event.data)
      pending.current = false
      if (packet.type === 'welcome') {
        if (!Array.isArray(packet.classes) || !packet.classes.length) return incompatibleRoom()
        accepted = true
        remember({ code: packet.code, token: packet.token })
        setClasses(packet.classes)
        setShots([])
        setCode(packet.code)
      } else if (packet.type === 'state') {
        if (!accepted || !packet.settings || !Array.isArray(packet.names) || !Array.isArray(packet.members) || !Array.isArray(packet.choices) ||
            packet.choices.length !== packet.members.length || !Number.isFinite(packet.reserve)) {
          return incompatibleRoom()
        }
        if (packet.setup) setup.current = packet.setup
        if (packet.changes) {
          if (!arena.current || packet.revision !== revision.current + 1) {
            ws.close()
            return
          }
          packet.game = mergeChanges(arena.current.getState().game, packet.changes)
        }
        revision.current = packet.revision
        setNotice('')
        setDeadline(Date.now() + packet.remaining)
        setStatus('room')
        setRoom(packet)
        const shot = packet.shot
        if (shot) setShots(queue => [...queue, shot])
        if (!packet.game || !setup.current) return
        const game = { ...packet.game, pvpSeat: packet.seat }
        if (arena.current) arena.current.dispatch(snapshot(game))
        else {
          arena.current = arenaStore(game, command)
          setInitial({ ...setup.current, game })
        }
      } else {
        setNotice(packet.message)
        if (!accepted || packet.type === 'closed') {
          remember(null)
          socket.current = null
          ws.close()
          setStatus(arena.current ? 'closed' : 'idle')
        }
      }
    }
    ws.onclose = () => {
      if (socket.current !== ws) return
      if (!ticket.current) {
        setStatus('idle')
        setNotice('Сервер недоступний. Спробуйте ще раз.')
        return
      }
      setStatus('connecting')
      timer.current = window.setTimeout(() => {
        if (ticket.current) connect({ type: 'resume', ...ticket.current })
      }, 1800)
    }
  }

  useEffect(() => {
    try {
      const value = sessionStorage.getItem(ticketKey)
      if (value) {
        ticket.current = JSON.parse(value)
        connect({ type: 'resume', ...ticket.current })
      }
    } catch { remember(null) }
    return () => {
      window.clearTimeout(timer.current)
      const ws = socket.current
      socket.current = null
      ws?.close()
    }
  }, [])

  function configure(change: Partial<Settings>) {
    socket.current?.send(JSON.stringify({ type: 'settings', ...change }))
  }

  function leave() {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send('{"type":"leave"}')
    remember(null)
    onMenu()
  }

  if (status === 'room' && initial && arena.current && room?.game) {
    const active = room.game.currentPlayerIndex
    const ended = stationsLost(room.game) || room.game.players.filter(p => p.controller !== 'ai' && p.data.lives > 0).length <= 1
    return (
      <Provider store={arena.current}>
        <GameField {...initial.setup} saved={initial} onMenu={leave}
          online={{
            shoot: point => command({ op: 'shoot', ...point }),
            install: point => command({ op: 'install', ...point }),
            shot: shots[0], finishShot,
          }} />
        <div className="pvp-turn" role="status">
          {room.game.players[room.seat].data.displayName} · {ended ? 'Бій завершено' :
            active === room.seat ? 'Ваш хід' : 'Ходить ' + room.game.players[active].data.displayName}
          {!ended && active < room.names.length && <Clock deadline={deadline} reserve={room.reserve} />}
          {notice && <div>{notice}</div>}
        </div>
      </Provider>
    )
  }
  if (status === 'room' && room) {
    const { fieldId, botCount, turnsBeforeCataclysm, seed } = room.settings
    const guest = room.seat !== 0
    const selected = classes.findIndex(c => c.name === room.choices[room.seat])
    const shown = Math.max(0, selected)
    const character = classes[shown]
    function choose(step: number) {
      const next = classes[(shown + step + classes.length) % classes.length]
      socket.current?.send(JSON.stringify({ type: 'character', name: next.name }))
    }
    const layout = room.settings.layout
    const maps = layout ? [...MAP_OPTIONS, { id: 'custom', label: 'Власна карта' }] : MAP_OPTIONS
    const required = room.members.length + botCount
    const crowded = fieldId === 'custom' && !validMap(layout, required)
    const index = maps.findIndex(map => map.id === fieldId)
    const changeMap = (step: number) => configure({
      fieldId: maps[(index + step + maps.length) % maps.length].id,
    })
    return (
      <section className="game-menu game-menu-setup pvp-room">
        <div className="game-menu-form">
          <div className="game-menu-map-section">
            <h2 className="game-menu-mode-title">Мережевий PvP</h2>
            {fieldId === 'custom' && layout
              ? <div className="custom-preview"><CustomBoard layout={layout} /></div>
              : <MapPreview fieldId={fieldId === 'random'
                ? 'pvp-random-' + seed + '-' + required : fieldId} />}
            <div className="game-menu-map-control" role="group" aria-label="Вибір карти">
              <button type="button" className="game-menu-arrow-button" aria-label="Попередня карта"
                disabled={guest} onClick={() => changeMap(-1)}>←</button>
              <span className="game-menu-map-name" aria-live="polite">{maps[index]?.label}</span>
              <button type="button" className="game-menu-arrow-button" aria-label="Наступна карта"
                disabled={guest} onClick={() => changeMap(1)}>→</button>
            </div>
            {!guest && <button type="button" className="game-menu-arrow-button edit-map"
              onClick={() => setEditing(true)}>{layout ? 'Редагувати власну карту' : 'Намалювати карту'}</button>}
            {!guest && editing && <MapEditor initial={layout ?? blankMap} required={required}
              onCancel={() => setEditing(false)} onApply={next => {
                configure({ fieldId: 'custom', layout: next })
                setEditing(false)
              }} />}
            {crowded && <p className="game-menu-error">Для старту потрібно {required} вільних клітинок.</p>}
          </div>
          <div className="game-menu-settings">
            <RoomCode code={code} />
            <ul className="pvp-roster" aria-label="Учасники кімнати">
              {room.names.map((nick, i) => {
                const hero = classes.find(c => c.name === room.choices[i])
                return (
                  <li key={nick}>
                    {hero
                      ? <img src={hero.image} alt="" />
                      : <span aria-label="Персонажа ще не обрано">?</span>}
                    <span>{hero && hero.displayName + ' '}{nick}{i === room.seat && ' (ви)'}{!room.members[i] && ' · офлайн'}</span>
                  </li>
                )
              })}
            </ul>
            <RoomNumber label="П’яні матроси" value={botCount} max={MAX_SAILORS}
              disabled={guest} onChange={n => configure({ botCount: n })} />
            <RoomNumber label="Ходів між катаклізмами" value={turnsBeforeCataclysm}
              disabled={guest} onChange={n => configure({ turnsBeforeCataclysm: n })} />
          </div>
          <section className="game-menu-players">
            <div className="pvp-picker" role="group" aria-label="Ваш персонаж">
              <button type="button" className="game-menu-arrow-button" aria-label="Попередній персонаж"
                onClick={() => choose(-1)}>←</button>
              <button type="button" className="pvp-character" aria-pressed={selected >= 0}
                onClick={() => choose(0)}>
                <img src={character.image} alt="" />
                <span aria-live="polite" aria-atomic="true">
                  <b>{character.displayName} · {character.points} ОД</b>
                  <small>{character.equipment.join(', ')}</small>
                  {selected < 0 && <strong>Обрати</strong>}
                </span>
              </button>
              <button type="button" className="game-menu-arrow-button" aria-label="Наступний персонаж"
                onClick={() => choose(1)}>→</button>
            </div>
          </section>
          <div className="game-menu-actions">
            {notice && <small role="alert">{notice}</small>}
            <button type="button" onClick={leave}>До меню</button>
            <button type="submit" disabled={guest || crowded || room.members.length < 2 ||
              !room.members.every(Boolean) || !room.choices.every(Boolean)}
              onClick={() => socket.current?.send('{"type":"start"}')}>{guest ? 'Очікуємо старту' : 'Почати бій'}</button>
          </div>
        </div>
      </section>
    )
  }
  return (
    <section className="game-menu pvp-lobby">
      <h1>Мережевий PvP</h1>
      {status === 'idle' && <>
        <input aria-label="Ім’я гравця" placeholder="Ваше ім’я" maxLength={18}
          value={name} onChange={e => setName(e.target.value)} />
        <button className="game-menu-continue" disabled={!name.trim()} onClick={() => connect({ type: 'create', name })}>Створити кімнату</button>
        <form onSubmit={e => { e.preventDefault(); connect({ type: 'join', code, name }) }}>
          <label htmlFor="pvp-code">Код кімнати</label>
          <input id="pvp-code" value={code} maxLength={8} autoComplete="off"
            onChange={e => setCode(e.target.value.trim().toUpperCase())} />
          <button disabled={!name.trim() || !/^[A-F0-9]{8}$/.test(code)}>Приєднатися</button>
        </form>
      </>}
      {status === 'connecting' && <p>З’єднання із сервером…</p>}
      {notice && <p role="alert">{notice}</p>}
      <button onClick={leave}>До меню</button>
    </section>
  )
}
