export type MessageType = 'info' | 'error'

export interface Message {
  id: number
  text: string
  type: MessageType
  isHiding: boolean
}

export interface ShowMessageOptions {
  type?: MessageType
  duration?: number
}
