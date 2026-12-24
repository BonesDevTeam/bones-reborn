'use client'

import { glide, makeStore as arenaStore, snapshot } from '../../store/store'
import { iceGlide } from '../../store/iceGlide'
import type { Animation as Shot, Command, Transition } from '../../game-engine/types'

import { useEffect, useRef, useState } from 'react'
import { Provider } from 'react-redux'
import GameField from '../GameField/GameField'
import BattleChat, { type ChatEntry, type LogEntry } from './BattleChat'
import type { SavedGame } from '../../lib/savedGame'
import type { GameState } from '../../store/gameSlice/types'
import type { ShotEffect } from '../EffectLayer/types'
import { MAX_SAILORS } from '../../model/Field/limits'
import { PVP_MAP_OPTIONS } from '../../model/Field/boardingMaps'
import MapEditor, { CustomBoard } from './MapEditor'
import { deckFor, fieldLayout, placedChests, placedNests } from '../../model/Field/customMap'
import { pvpCapacity, pvpField, pvpPreviewId } from '../../model/Field/pvpField'
import MapPreview from '../MapPreview/MapPreview'
import { preview } from '../../game-engine/preview'
import './OnlineGame.css'

import type { PvpSettings as Settings } from '../../game-engine/types'
import getGameResult from '../../model/Field/gameResult'
type Ticket = { code: string; token: string }
type Character = { name: string; displayName: string; image: string; points: number; equipment: string[] }
type Changes = Partial<Pick<GameState, 'currentPlayerIndex' | 'turnNumber' | 'treasure' | 'itemsUsed' | 'steps' |
  'fatalities' | 'activeItemIndex' | 'isBusy' | 'cataclysms' | 'waterGenerated' | 'cannonStats' | 'cannonWarning'>> & {
  players?: [number, GameState['players'][number]][]
  moves?: [number, GameState['players'][number]['position'], number][]
  statics?: [number, GameState['statics'][number]][]
  allStatics?: GameState['statics']
  staticOrder?: (number | GameState['statics'][number])[]
}
function mergeChanges(previous: GameState, changes: Changes): GameState {
  const { players, moves, statics, allStatics, staticOrder, ...values } = changes
  const result = { ...previous, ...values }
  if (staticOrder) result.statics = staticOrder.map(slot => typeof slot === 'number' ? previous.statics[slot] : slot)
  if (allStatics) result.statics = allStatics
  if (players || moves) {
    result.players = previous.players.slice()
    for (const [i, player] of players ?? []) result.players[i] = player
    for (const [i, position, currentMovePoints] of moves ?? []) {
      const slot = previous.players[i]
      result.players[i] = { ...slot, position, data: { ...slot.data, currentMovePoints } }
    }
  }
  if (statics) {
    result.statics = previous.statics.slice()
    for (const [i, slot] of statics) result.statics[i] = slot
  }
  return result
}
type Packet =
  | { type: 'welcome'; code: string; token: string; classes: Character[]; messages?: ChatEntry[]; logs?: LogEntry[] }
  | { type: 'state'; log?: LogEntry; names: string[]; settings: Settings; setup?: Omit<SavedGame, 'game'>; seat: number; members: boolean[]; choices: string[]; ready: boolean[]; remaining: number; reserve: number; revision: number; game?: GameState; changes?: Changes; shot?: Shot; stairs?: Transition['stairs'] }
  | { type: 'error' | 'closed'; message: string }

type StatePacket = Extract<Packet, { type: 'state' }>
type ServerMessage = Packet
  | { type: 'chat'; entry: ChatEntry }
  | { type: 'chatError'; message: string }
  | { type: 'batch'; seat: number; frames: Omit<StatePacket, 'seat'>[]; acknowledge?: number }
  | { type: 'clock'; revision: number; remaining: number }

const ticketKey = 'bones27.pvp'
const REMOTE_STEP_MS = 120

function RoomNumber({ label, value, max, min = 0, hint, disabled, onChange }: {
  label: string; value: number; max?: number; min?: number; hint?: string; disabled: boolean; onChange: (n: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const number = Number(draft ?? value)
  function update(n: number) {
    if (Number.isSafeInteger(n) && n >= min && n <= (max ?? Number.MAX_SAFE_INTEGER)) onChange(n)
  }
  return (
    <label>
      <span>{label}</span>
      <div className="game-menu-number-control">
        <button type="button" aria-label={'Зменшити — ' + label} disabled={disabled || number <= min}
          onClick={() => update(number - 1)}>−</button>
        <input type="number" inputMode="numeric" min={min} max={max} step={1} disabled={disabled}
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
        {hint ?? (max !== undefined ? `Від 0 до ${max}` : '0 — без катаклізмів')}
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
    <span className="clock-label">Хід </span>{formatTime(base)} · <span className={base === 0 ? 'reserve-active' : undefined}>
      <span className="clock-label">Резерв </span>{formatTime(Math.min(remaining, reserve))}
    </span>
  </span>
}

export default function OnlineGame({ onMenu }: { onMenu: () => void }) {
  const socket = useRef<WebSocket | null>(null)
  const ticket = useRef<Ticket | null>(null)
  const setup = useRef<Omit<SavedGame, 'game'> | null>(null)
  const revision = useRef(0)
  const confirmed = useRef<GameState | null>(null)
  const pending = useRef<Command | null>(null)
  const buffered = useRef<Command | null>(null)
  const playing = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const arena = useRef<ReturnType<typeof arenaStore> | null>(null)
  const [initial, setInitial] = useState<SavedGame | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [status, setStatus] = useState<'idle' | 'connecting' | 'room' | 'closed'>('idle')
  const [notice, setNotice] = useState('')
  const [room, setRoom] = useState<Extract<Packet, { type: 'state' }> | null>(null)
  const [deadline, setDeadline] = useState(0)
  const [classes, setClasses] = useState<Character[]>([])
  const [stairs, setStairs] = useState<Transition['stairs']>()
  const [shot, setShot] = useState<ShotEffect>()
  const [messages, setMessages] = useState<ChatEntry[]>([])
  const [chatError, setChatError] = useState('')
  const chatAfter = useRef(0)
  const logs = useRef<LogEntry[]>([])

  function sendChat(text: string) {
    const ws = socket.current
    if (!ws || ws.readyState !== WebSocket.OPEN || Date.now() < chatAfter.current) {
      setChatError('Зачекайте мить і спробуйте ще раз.')
      return false
    }
    chatAfter.current = Date.now() + 650
    setChatError('')
    ws.send(JSON.stringify({ type: 'chat', text }))
    return true
  }

  function remember(value: Ticket | null) {
    ticket.current = value
    try {
      if (value) sessionStorage.setItem(ticketKey, JSON.stringify(value))
      else sessionStorage.removeItem(ticketKey)
    } catch { /* In-memory reconnect still works. */ }
  }

  function command(data: Command) {
    const ws = socket.current
    const game = confirmed.current
    if (!ws || ws.readyState !== WebSocket.OPEN || playing.current || !game ||
        game.isBusy || game.currentPlayerIndex !== game.pvpSeat) return
    if (pending.current) {
      // Hold one follow-up input only for actions with a predictable result.
      if (!buffered.current && (pending.current.op === 'select' ||
          (pending.current.op === 'move' && data.op === 'move'))) buffered.current = data
      return
    }
    pending.current = data
    ws.send(JSON.stringify({ type: 'action', revision: revision.current, ...data }))
    // Preview only deterministic changes. Incoming deltas always use the confirmed state.
    const predicted = preview(game, data)
    if (predicted) arena.current?.dispatch(snapshot(predicted))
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
    type Frame = { packet: StatePacket; game: GameState; deadline: number }
    let lobby: Pick<Frame['packet'], 'names' | 'members' | 'choices' | 'settings' | 'ready'> | undefined
    const queue: Frame[] = []
    let acknowledge: number | undefined
    let clock: { revision: number; deadline: number } | undefined
    let receivingBatch = false
    function display(frame: Frame) {
      if (frame.packet.log) logs.current.push(frame.packet.log)
      setRoom(frame.packet)
      setDeadline(clock?.revision === frame.packet.revision ? clock.deadline : frame.deadline)
      arena.current?.dispatch(snapshot(frame.game))
    }
    let finishActive: (() => void) | undefined
    let stepTimer: number | undefined
    function remoteStep(frame: Frame) {
      const before = arena.current?.getState().game
      if (!before || !frame.packet.changes) return false
      const actor = before.currentPlayerIndex
      if (actor === frame.packet.seat) return false
      const from = before.players[actor]
      const to = frame.game.players[actor]
      if (!from || !to || from.isRespawning || to.isRespawning) return false
      return Math.abs(from.position.x - to.position.x) + Math.abs(from.position.y - to.position.y) === 1
    }
    function drain() {
      if (socket.current !== ws || playing.current) return
      while (queue.length) {
        const frame = queue.shift()!
        const effect = frame.packet.shot
        if (!effect || document.hidden) {
          const stairs = !document.hidden && frame.packet.stairs
          if (stairs) setStairs(stairs)
          const before = arena.current?.getState().game
          const motion = !document.hidden && !stairs && before && frame.packet.changes &&
            iceGlide(before, frame.game)
          const hold = motion || stairs || (!document.hidden && remoteStep(frame))
          if (motion) arena.current?.dispatch(glide(motion))
          else display(frame)
          if (hold) {
            // Count the time spent waiting for the next packet toward the step interval.
            playing.current = true
            const finish = () => {
              if (socket.current !== ws || finishActive !== finish) return
              window.clearTimeout(stepTimer)
              if (motion) display(frame)
              finishActive = undefined
              playing.current = false
              drain()
            }
            finishActive = finish
            stepTimer = window.setTimeout(finish, motion ? motion.duration : stairs ? 700 : REMOTE_STEP_MS)
            return
          }
          continue
        }
        playing.current = true
        let applied = false
        const impact = () => {
          if (applied || socket.current !== ws) return
          applied = true
          display(frame)
        }
        const finish = () => {
          if (socket.current !== ws || finishActive !== finish) return
          finishActive = undefined
          impact()
          playing.current = false
          setShot(undefined)
          drain()
        }
        finishActive = finish
        setShot({
          ...effect,
          playbackRate: () => Math.min(6, 1 + Math.floor(queue.length / 10)),
          onImpact: effect.flood ? () => {} : impact,
          onDone: finish,
        })
        return
      }
      if (acknowledge !== undefined && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'played', revision: acknowledge }))
        acknowledge = undefined
      }
    }
    const skipHidden = () => { if (document.hidden) finishActive?.() }
    document.addEventListener('visibilitychange', skipHidden)
    ws.onopen = () => ws.send(JSON.stringify({ ...request, compact: true, batches: true }))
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
      const message: ServerMessage = JSON.parse(event.data)
      if (message.type === 'chat') {
        setMessages(list => [...list.slice(-99), message.entry])
        return
      }
      if (message.type === 'chatError') {
        setChatError(message.message)
        return
      }
      if (message.type === 'clock') {
        if (message.revision !== revision.current) return
        clock = { revision: message.revision, deadline: Date.now() + message.remaining }
        if (!playing.current) setDeadline(clock.deadline)
        return
      }
      if (message.type !== 'batch') return receive(message)
      if (!confirmed.current || !message.frames.length || message.frames.some((frame, index) =>
        frame.type !== 'state' || !frame.changes || frame.revision !== revision.current + index + 1)) {
        ws.close()
        return
      }
      receivingBatch = true
      for (const frame of message.frames) receive({ ...frame, seat: message.seat })
      receivingBatch = false
      if (message.acknowledge === revision.current && confirmed.current.currentPlayerIndex === message.seat) {
        acknowledge = message.acknowledge
      }
      drain()
    }
    function receive(packet: Packet) {
      if (packet.type === 'welcome') {
        if (!Array.isArray(packet.classes) || !packet.classes.length) return incompatibleRoom()
        accepted = true
        if (ticket.current?.code !== packet.code) logs.current = []
        const lastRevision = logs.current.at(-1)?.revision ?? 0
        logs.current.push(...(packet.logs ?? []).filter(entry => entry.revision > lastRevision))
        setMessages(packet.messages ?? [])
        setChatError('')
        remember({ code: packet.code, token: packet.token })
        setClasses(packet.classes)
        confirmed.current = null
        pending.current = buffered.current = null
        playing.current = false
        setShot(undefined)
        setCode(packet.code)
      } else if (packet.type === 'state') {
        if (packet.changes && !packet.settings && lobby) Object.assign(packet, lobby)
        if (!accepted || !packet.settings || !Array.isArray(packet.names) || !Array.isArray(packet.members) || !Array.isArray(packet.choices) ||
            !Array.isArray(packet.ready) || packet.ready.length !== packet.members.length ||
            packet.choices.length !== packet.members.length || !Number.isFinite(packet.reserve)) {
          return incompatibleRoom()
        }
        if (!packet.changes) {
          const { names, members, choices, settings, ready } = packet
          lobby = { names, members, choices, settings, ready }
        }
        if (packet.setup) setup.current = packet.setup
        if (packet.changes) {
          if (!confirmed.current || packet.revision !== revision.current + 1) {
            ws.close()
            return
          }
          packet.game = mergeChanges(confirmed.current, packet.changes)
        }
        // A peer reconnecting can trigger another full snapshot of the same revision.
        if (confirmed.current && packet.revision <= revision.current) return
        revision.current = packet.revision
        setNotice('')
        setStatus('room')
        if (!packet.game || !setup.current) {
          setRoom(packet)
          return
        }
        const game = { ...packet.game, pvpSeat: packet.seat }
        const previous = confirmed.current
        confirmed.current = game
        const sent = pending.current
        const next = buffered.current
        pending.current = buffered.current = null
        if (!arena.current) {
          arena.current = arenaStore(game, command)
          setInitial({ ...setup.current, game })
        }
        queue.push({ packet, game, deadline: packet.remaining ? Date.now() + packet.remaining : 0 })
        if (receivingBatch) return
        drain()
        if (next && previous && game.turnNumber === previous.turnNumber &&
            game.currentPlayerIndex === packet.seat && !game.isBusy && !playing.current) {
          const from = previous.players[packet.seat].position
          const to = game.players[packet.seat].position
          if ((sent?.op === 'select' && game.activeItemIndex === sent.index) ||
              (sent?.op === 'move' && to.x - from.x === sent.x && to.y - from.y === sent.y)) command(next)
        }
      } else {
        if (pending.current && confirmed.current) arena.current?.dispatch(snapshot(confirmed.current))
        pending.current = buffered.current = null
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
      window.clearTimeout(stepTimer)
      document.removeEventListener('visibilitychange', skipHidden)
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
    const ended = room.game.treasure ? !!getGameResult(room.game) : room.game.players.filter(p => p.controller !== 'ai' && p.data.lives > 0).length <= 1
    const turnLabel = ended ? 'Бій завершено' : active === room.seat ? 'Ваш хід' : room.game.players[active].data.displayName
    return (
      <Provider store={arena.current}>
        <GameField {...initial.setup} saved={initial} effect={shot} stairs={stairs} onMenu={leave}
          online={{
            turnLabel,
            turnInfo: <>
              <span className="pvp-turn" title={turnLabel}>
                <span className="pvp-full-name">{turnLabel}</span>
                <span className="pvp-short-name">{ended || active === room.seat ? turnLabel : room.names[active] ?? turnLabel}</span>
              </span>
              {!ended && active < room.names.length && deadline > 0 && <Clock deadline={deadline} reserve={room.reserve} />}
            </>,
          }} />
        <BattleChat messages={messages} logs={logs.current} code={code} seat={room.seat}
          send={sendChat} error={chatError} />
        {notice && <div className="pvp-notice" role="status">{notice}</div>}
      </Provider>
    )
  }
  if (status === 'room' && room) {
    const { fieldId, botCount, turnsBeforeCataclysm, seed, variant, lives, rounds, chestCount = 1, nestCount = 0 } = room.settings
    const treasure = variant === 'treasure'
    const switchMode = () => configure({
      variant: treasure ? 'king' : 'treasure',
      lives: treasure && !lives ? 3 : lives,
    })
    const guest = room.seat !== 0
    const ready = room.ready[room.seat]
    const selected = classes.findIndex(c => c.name === room.choices[room.seat])
    const shown = Math.max(0, selected)
    const character = classes[shown]
    function choose(step: number) {
      const next = classes[(shown + step + classes.length) % classes.length]
      socket.current?.send(JSON.stringify({ type: 'character', name: next.name }))
    }
    const layout = room.settings.layout
    const grid = layout ? deckFor(layout).grid : undefined
    const maps = grid ? [...PVP_MAP_OPTIONS, {
      id: 'custom', label: `Власна карта · ${grid.columns} × ${grid.rows}`,
    }] : PVP_MAP_OPTIONS
    const capacity = pvpCapacity(fieldId, seed, layout)
    const participants = room.members.length + botCount
    const placed = fieldId === 'custom' ? placedChests(layout) : 0
    const fixedNests = fieldId === 'custom' ? placedNests(layout) : 0
    const extraNests = Math.max(0, nestCount - fixedNests)
    const required = participants + extraNests + (treasure ? Math.max(0, chestCount - placed) + 1 : 0)
    const crowded = required > capacity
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
              ? <div className="custom-preview"><CustomBoard layout={treasure ? layout : layout.replaceAll('D', '.')} /></div>
              : <MapPreview fieldId={pvpPreviewId(fieldId, seed, Math.min(required, capacity))} />}
            <div className="game-menu-map-control" role="group" aria-label="Вибір карти">
              <button type="button" className="game-menu-arrow-button" aria-label="Попередня карта"
                disabled={guest} onClick={() => changeMap(-1)}>←</button>
              <span className="game-menu-map-name" aria-live="polite">{maps[index]?.label}</span>
              <button type="button" className="game-menu-arrow-button" aria-label="Наступна карта"
                disabled={guest} onClick={() => changeMap(1)}>→</button>
            </div>
            <div className="game-menu-map-control" role="group" aria-label="Режим гри">
              <button type="button" className="game-menu-arrow-button" aria-label="Попередній режим"
                disabled={guest} onClick={switchMode}>←</button>
              <span className="game-menu-map-name pvp-variant" aria-live="polite">
                {treasure ? 'Скриня мерця' : 'Король гори'}
              </span>
              <button type="button" className="game-menu-arrow-button" aria-label="Наступний режим"
                disabled={guest} onClick={switchMode}>→</button>
            </div>
            <span className="game-menu-field-hint">{treasure
              ? 'Збери найбільше дублонів. +1 за скриню, вбивство суперника чи бота або знищення гармати.'
              : 'Залишся останнім на палубі.'}</span>
            {!guest && <button type="button" className="game-menu-arrow-button edit-map"
              onClick={() => {
                if (fieldId === 'custom' && layout) setEditing(layout)
                else setEditing(fieldLayout(pvpField(fieldId, seed, Math.min(required, capacity))))
              }}>{fieldId === 'custom' ? 'Редагувати власну карту' : 'Намалювати карту'}</button>}
            {!guest && editing && <MapEditor initial={editing} participants={participants} nestCount={nestCount} chestCount={treasure ? chestCount : 0}
              onCancel={() => setEditing(null)} onApply={next => {
                configure({ fieldId: 'custom', layout: next })
                setEditing(null)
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
                    <span>{hero && hero.displayName + ' '}{nick}{i === room.seat && ' (ви)'}
                      {!room.members[i] ? ' · офлайн' : i === 0 ? ' · господар' :
                        room.ready[i] ? <small className="pvp-ready">✓ Підтверджено</small> : null}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
          <section className="game-menu-players">
            <div className="pvp-picker" role="group" aria-label="Ваш персонаж">
              <button type="button" className="game-menu-arrow-button" aria-label="Попередній персонаж"
                onClick={() => choose(-1)}>←</button>
              <div className="pvp-character">
                <img src={character.image} alt="" />
                <span aria-live="polite" aria-atomic="true">
                  <b>{character.displayName} · {character.points} ОД</b>
                  <small>{character.equipment.join(', ')}</small>
                </span>
              </div>
              <button type="button" className="game-menu-arrow-button" aria-label="Наступний персонаж"
                onClick={() => choose(1)}>→</button>
            </div>
          </section>
          <details className="pvp-mode-settings">
            <summary>Налаштування режиму</summary>
            <div className="game-menu-settings">
              <RoomNumber label="Життів" value={lives} min={treasure ? 0 : 1}
                hint={treasure ? '0 — безлімітні життя (∞)' : 'Від 1 життя'}
                disabled={guest} onChange={n => configure({ lives: n })} />
              {treasure && <RoomNumber label="Ходів на гру" value={rounds} min={1}
                hint="Повні кола" disabled={guest} onChange={n => configure({ rounds: n })} />}
              {treasure && <RoomNumber label="Скринь мерця" value={chestCount} min={Math.max(1, placed)}
                max={Math.max(1, placed + capacity - participants - extraNests - 1)}
                hint={placed ? `На карті вже розставлено: ${placed}` : 'Від 1 скрині'}
                disabled={guest} onChange={n => configure({ chestCount: n })} />}
              <RoomNumber label="П’яні матроси" value={botCount} max={MAX_SAILORS}
                disabled={guest} onChange={n => configure({ botCount: n })} />
              <RoomNumber label="Щурячі гнізда" value={Math.max(nestCount, fixedNests)}
                min={fixedNests} max={Math.max(10, fixedNests)}
                hint={fixedNests ? `На карті вже розставлено: ${fixedNests}` : 'Від 0 до 10'}
                disabled={guest} onChange={n => configure({ nestCount: n })} />
              <RoomNumber label="Ходів між катаклізмами" value={turnsBeforeCataclysm}
                disabled={guest} onChange={n => configure({ turnsBeforeCataclysm: n })} />
            </div>
          </details>
          <div className="game-menu-actions">
            {notice && <small role="alert">{notice}</small>}
            <button type="button" onClick={leave}>До меню</button>
            {guest ? (
              <button type="button" className="pvp-confirm" aria-pressed={ready}
                onClick={() => socket.current?.send(JSON.stringify({
                  type: 'ready', name: character.name, ready: !ready,
                }))}>{ready ? 'Скасувати підтвердження' : 'Підтвердити вибір'}</button>
            ) : (
              <button type="submit" disabled={crowded || room.members.length < 2 ||
                !room.members.every(Boolean) || !room.ready.every(Boolean)}
                onClick={() => socket.current?.send('{"type":"start"}')}>Почати бій</button>
            )}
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
