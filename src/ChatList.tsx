import { useState } from 'react'
import type { ChatInfo } from './api'
import { Icon } from './Icon'

const SHOWN = 4

type Props = {
  chats: ChatInfo[]
  openId: string | null
  locked: boolean
  onOpen: (id: string) => void
  onDelete: (id: string) => void
}

// The user's saved chats, newest first.
export function ChatList({ chats, openId, locked, onOpen, onDelete }: Props) {
  const [showAll, setShowAll] = useState(false)
  if (chats.length === 0) return null
  return (
    <section className="chats">
      <h2>Your chats</h2>
      <ul>
        {(showAll ? chats : chats.slice(0, SHOWN)).map((chat) => (
          <li key={chat.id} className={chat.id === openId ? 'open' : undefined}>
            <button
              className="chat-title"
              onClick={() => onOpen(chat.id)}
              disabled={locked}
              aria-current={chat.id === openId ? 'true' : undefined}
              title={chat.title}
            >
              {chat.title}
            </button>
            <button
              className="chat-delete"
              onClick={() => window.confirm(`Delete the chat “${chat.title}”?`) && onDelete(chat.id)}
              disabled={locked}
              aria-label={`Delete chat ${chat.title}`}
            >
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
      {chats.length > SHOWN && (
        <button className="text-button" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Show fewer' : `Show all ${chats.length}`}
        </button>
      )}
    </section>
  )
}
