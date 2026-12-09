'use client'

import { useSyncExternalStore } from 'react'
import {
  getMessages,
  getServerMessages,
  subscribeMessages,
} from '../../lib/messages/messages'
import './MessageLayer.css'

export default function MessageLayer() {
  const messages = useSyncExternalStore(
    subscribeMessages,
    getMessages,
    getServerMessages,
  )

  return (
    <div className="message-layer" role="status" aria-live="polite">
      {messages.map((message) => (
        <p
          key={message.id}
          className={`message message-${message.type}${
            message.isHiding ? ' is-hiding' : ''
          }`}
        >
          {message.text}
          {message.image && (
            <img className="message-image" src={message.image.src} alt={message.image.alt} />
          )}
        </p>
      ))}
    </div>
  )
}
