import { useEffect, useState } from 'react'
import * as api from './api'

const EMPTY_CHAT: api.Chat = { status: 'ready', steps: [], approval: null, error: null }
const POLL_MS = 1000

// All the chat state and logic. App.tsx only has to show it.
export function useAgentChat() {
  const [chatId, setChatId] = useState<string | null>(null)
  const [chat, setChat] = useState(EMPTY_CHAT)
  const [resume, setResume] = useState<File | null>(null)
  const [savedJobs, setSavedJobs] = useState<api.SavedJob[]>([])
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  function startAgain() {
    setChatId(null)
    setChat(EMPTY_CHAT)
  }

  // While the agent is working, ask the backend "what is new?" every second.
  useEffect(() => {
    if (!chatId || chat.status !== 'working') return
    let stopped = false
    const timer = setTimeout(async () => {
      try {
        const latest = await api.readChat(chatId)
        if (stopped) return
        setChat(latest)
        setError('')
      } catch (e) {
        if (stopped) return
        setError((e as Error).message)
        if (e instanceof api.ApiError && e.status === 404) startAgain()
        else setChat((old) => ({ ...old })) // a new object runs this effect again, so we keep trying
      }
    }, POLL_MS)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [chatId, chat])

  // Load the saved jobs at the start, and again each time the agent saves one.
  const saveCount = chat.steps.filter((step) => step.type === 'tool' && step.output.status === 'saved').length
  useEffect(() => {
    api.readSavedJobs().then(setSavedJobs, (e: Error) => setError(e.message))
  }, [saveCount])

  // Run one request, blocking double clicks and showing any error. Returns true if it worked.
  async function run(action: () => Promise<void>) {
    if (sending) return false
    setSending(true)
    setError('')
    try {
      await action()
      return true
    } catch (e) {
      setError((e as Error).message)
      if (e instanceof api.ApiError && e.status === 404) startAgain()
      return false
    } finally {
      setSending(false)
    }
  }

  return {
    chat,
    resume,
    savedJobs,
    error,
    sending,
    newChat: startAgain,

    send: (text: string) =>
      run(async () => {
        const id = chatId ?? (await api.createChat(resume))
        setChatId(id)
        setChat(await api.sendMessage(id, text))
      }),

    // A new resume needs a new chat, because the agent remembers the old resume.
    chooseResume: (file: File | null) =>
      run(async () => {
        const id = await api.createChat(file)
        setResume(file)
        setChatId(id)
        setChat(EMPTY_CHAT)
      }),

    approve: (approved: boolean) =>
      run(async () => {
        if (chatId) setChat(await api.sendApproval(chatId, approved))
      }),

    retry: () =>
      run(async () => {
        if (chatId) setChat(await api.retryChat(chatId))
      }),
  }
}
