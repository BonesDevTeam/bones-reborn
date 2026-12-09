export type MessageType = 'info' | 'error'

interface MessageImage {
  src: string
  alt: string
}

export interface Message {
  id: number
  text: string
  type: MessageType
  isHiding: boolean
  image?: MessageImage
}

export interface ShowMessageOptions {
  type?: MessageType
  duration?: number
  image?: MessageImage
}
