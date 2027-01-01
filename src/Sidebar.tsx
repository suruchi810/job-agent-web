import type { ChatInfo } from './api'
import { ChatList } from './ChatList'
import { Icon } from './Icon'
import { Locations } from './Locations'
import { ResumeCard } from './ResumeCard'

type Props = {
  name: string
  chats: ChatInfo[]
  chatId: string | null
  resume: string | null
  savedCount: number
  savedOpen: boolean // the saved jobs page is open
  locked: boolean
  canStartNew: boolean
  onNewChat: () => void
  onOpenChat: (id: string) => void
  onDeleteChat: (id: string) => void
  onChooseResume: (file: File) => Promise<boolean>
  onDeleteResume: () => void
  onOpenSaved: () => void
  onLogout: () => void
}

export function Sidebar({ name, chats, chatId, resume, savedCount, savedOpen, locked, canStartNew, ...actions }: Props) {
  return (
    <aside id="sidebar">
      <h1 className="brand">
        <Icon name="compass" />
        Job Agent
      </h1>
      <button className="side-button main" onClick={actions.onNewChat} disabled={locked || !canStartNew}>
        <Icon name="plus" />
        New chat
      </button>
      <button className="side-button saved-link" onClick={actions.onOpenSaved} aria-current={savedOpen ? 'page' : undefined}>
        <Icon name="save" />
        Saved jobs
        <span>{savedCount}</span>
      </button>

      <ChatList
        chats={chats}
        openId={chatId}
        locked={locked}
        onOpen={actions.onOpenChat}
        onDelete={actions.onDeleteChat}
      />
      <ResumeCard
        resume={resume}
        locked={locked}
        onChoose={actions.onChooseResume}
        onDelete={actions.onDeleteResume}
      />
      <Locations />

      <div className="account">
        <span title={name}>{name}</span>
        <button onClick={actions.onLogout}>
          <Icon name="logout" />
          Log out
        </button>
      </div>
    </aside>
  )
}
