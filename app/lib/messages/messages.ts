import type { Message, ShowMessageOptions } from './types'

const DEFAULT_DURATION = 1800
const HIDE_DURATION = 500
const MAX_MESSAGES = 3

const EMPTY: Message[] = []

let messages: Message[] = EMPTY
let nextId = 1
const listeners = new Set<() => void>()

function setMessages(next: Message[]) {
  messages = next
  listeners.forEach((listener) => listener())
}

function hideMessage(id: number) {
  setMessages(
    messages.map((item) => (item.id === id ? { ...item, isHiding: true } : item)),
  )
  setTimeout(
    () => setMessages(messages.filter((item) => item.id !== id)),
    HIDE_DURATION,
  )
}

// Shows a temporary message; can be called from anywhere.
export function showMessage(
  text: string,
  { type = 'info', duration = DEFAULT_DURATION, image }: ShowMessageOptions = {},
) {
  const existing = messages.find(
      (item) =>
        item.text === text &&
        item.image?.src === image?.src &&
        item.image?.alt === image?.alt &&
        !item.isHiding,
  )
  if (existing) return existing.id

  const id = nextId++
  setMessages([...messages, { id, text, type, isHiding: false, image }].slice(-MAX_MESSAGES))
  setTimeout(() => hideMessage(id), duration)
  return id
}

export function subscribeMessages(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getMessages() {
  return messages
}

export function getServerMessages() {
  return EMPTY
}
