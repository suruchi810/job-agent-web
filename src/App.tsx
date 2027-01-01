import { useEffect, useState } from 'react'
import * as api from './api'
import { ChatPage } from './ChatPage'
import { LoginPage } from './LoginPage'

// Shows the login page or the chat, depending on whether someone is logged in.
export default function App() {
  const [session, setSession] = useState(api.loadSession)

  // The backend answers 401 when the login has expired. Then we go back to the login page.
  useEffect(() => api.onLoginExpired(() => setSession(null)), [])

  if (!session) return <LoginPage onLogin={setSession} />
  return (
    <ChatPage
      name={session.name || session.email}
      onLogout={() => {
        api.logOut()
        setSession(null)
      }}
    />
  )
}
