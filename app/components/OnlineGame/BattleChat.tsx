import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './BattleChat.css'

export type ChatEntry = { id: number; seat: number; name: string; text: string }
export type LogEntry = { revision: number; round: number; lines: string[] }

type Props = {
  messages: ChatEntry[]
  logs: LogEntry[]
  seat: number
  code: string
  error: string
  send: (text: string) => boolean
}

export default function BattleChat({ messages, logs, seat, code, error, send }: Props) {
  const key = 'bones27.chat.' + code
  const [read, setRead] = useState(() => {
    try { return Number(sessionStorage.getItem(key)) || 0 } catch { return 0 }
  })
  const [open, setOpen] = useState(false)
  const [journal, setJournal] = useState(false)
  const [draft, setDraft] = useState('')
  const [limit, setLimit] = useState(80)
  const [visible, setVisible] = useState(!document.hidden)
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const [atEnd, setAtEnd] = useState(true)
  const last = messages.at(-1)?.id ?? 0
  const unread = messages.some(m => m.seat !== seat && m.id > read)
  const latest = journal ? logs.at(-1)?.revision : last

  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  useEffect(() => {
    if (!open || journal || !visible || !atEnd || last <= read) return
    setRead(last)
    try { sessionStorage.setItem(key, String(last)) } catch { /* Keep in memory. */ }
  }, [open, journal, visible, atEnd, last, read, key])

  useLayoutEffect(() => {
    if (!open) return
    follow.current = true
    setAtEnd(true)
    setLimit(80)
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [open, journal])
  useLayoutEffect(() => {
    if (open && follow.current && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [open, latest, limit])

  return <>
    <button type="button" className="chat-launch" aria-label={unread ? 'Чат, є непрочитані повідомлення' : 'Чат і журнал'}
      onClick={() => {
        if (unread) setJournal(false)
        dialog.current?.showModal()
        setOpen(true)
      }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2Z M7 9h10 M7 13h6" />
      </svg>
      {unread && <i />}
    </button>
    <dialog ref={dialog} className="battle-chat" aria-label="Чат і журнал бою"
      onClose={() => setOpen(false)} onKeyDown={e => e.stopPropagation()}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      {open && <section>
        <header>
          <button aria-pressed={!journal} onClick={() => setJournal(false)}>Чат{unread && <i />}</button>
          <button aria-pressed={journal} onClick={() => setJournal(true)}>Журнал</button>
          <button aria-label="Закрити" onClick={() => dialog.current?.close()}>×</button>
        </header>
        <div className="battle-feed" ref={list} onScroll={e => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.clientHeight - el.scrollTop < 24
          setAtEnd(follow.current)
        }}>
          {journal ? <>
            {logs.length > limit && <button onClick={() => {
              const el = list.current!
              const offset = el.scrollHeight - el.scrollTop
              setLimit(n => n + 80)
              requestAnimationFrame(() => { el.scrollTop = el.scrollHeight - offset })
            }}>Попередні події</button>}
            {!logs.length && <p>Подій ще немає</p>}
            {logs.slice(-limit).map(entry => <article key={entry.revision}>
              <small>Хід {entry.round}</small>
              {entry.lines.map((line, i) => <div key={i}>{line}</div>)}
            </article>)}
          </> : <>
            {!messages.length && <p>Повідомлень ще немає</p>}
            {messages.map(m => <article key={m.id} data-own={m.seat === seat}>
              <b>{m.name}</b> {m.text}
            </article>)}
          </>}
        </div>
        {!atEnd && <button className="chat-down" onClick={() => {
          if (list.current) list.current.scrollTop = list.current.scrollHeight
        }}>До останніх ↓</button>}
        {!journal && <form onSubmit={e => {
          e.preventDefault()
          if (draft.trim() && send(draft.trim())) {
            follow.current = true
            setDraft('')
          }
        }}>
          {error && <small role="alert">{error}</small>}
          <input aria-label="Повідомлення" placeholder="Повідомлення…" value={draft}
            maxLength={200} onChange={e => setDraft(e.target.value)} />
          <button disabled={!draft.trim()} aria-label="Надіслати">➤</button>
        </form>}
      </section>}
    </dialog>
  </>
}
