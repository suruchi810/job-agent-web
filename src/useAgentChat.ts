import { useEffect, useState } from 'react'
import * as api from './api'

const EMPTY_CHAT: api.Chat = { status: 'ready', steps: [], approval: null, error: null }
const POLL_MS = 1000

// All the chat state and logic. App.tsx only has to show it.
export function useAgentChat() {
  const [chatId, setChatId] = useState(api.loadOpenChat)
  const [chat, setChat] = useState(EMPTY_CHAT)
  const [chats, setChats] = useState<api.ChatInfo[]>([])
  const [resume, setResume] = useState<string | null>(null) // the file name; null means the sample
  const [savedJobs, setSavedJobs] = useState<api.SavedJob[]>([])
  const [error, setError] = useState('')
  const [sending, setSending] = useState(() => api.loadOpenChat() !== null) // true while a saved chat loads

  function openChat(id: string | null, content: api.Chat) {
    api.saveOpenChat(id)
    setChatId(id)
    setChat(content)
  }

  const startAgain = () => openChat(null, EMPTY_CHAT)

  // At the start: the saved resume, and the chat that was open before a refresh.
  useEffect(() => {
    api.readResume().then(setResume, (e: Error) => setError(e.message))
    const id = api.loadOpenChat()
    if (!id) return
    api
      .readChat(id)
      .then(setChat, (e: Error) => {
        if (e instanceof api.ApiError && e.status === 404) startAgain()
        else setError(e.message)
      })
      .finally(() => setSending(false))
  }, [])

  // The list of chats changes when a chat gets its first message or is closed.
  const hasMessages = chat.steps.length > 0
  useEffect(() => {
    api.listChats().then(setChats, (e: Error) => setError(e.message))
  }, [chatId, hasMessages])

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
    chatId,
    chats,
    resume,
    savedJobs,
    error,
    sending,
    newChat: startAgain,

    send: (text: string) =>
      run(async () => {
        const id = chatId ?? (await api.createChat())
        setChatId(id)
        openChat(id, await api.sendMessage(id, text))
      }),

    openChat: (id: string) => run(async () => openChat(id, await api.readChat(id))),

    deleteChat: (id: string) =>
      run(async () => {
        await api.deleteChat(id)
        setChats((old) => old.filter((item) => item.id !== id))
        if (id === chatId) startAgain()
      }),

    // A new resume needs a new chat, because the agent remembers the old resume.
    chooseResume: (file: File) =>
      run(async () => {
        setResume(await api.saveResume(file))
        startAgain()
      }),

    // The backend also deletes the chats that used the resume.
    deleteResume: () =>
      run(async () => {
        await api.deleteResume()
        setResume(null)
        startAgain()
        setChats(await api.listChats())
        setSavedJobs(await api.readSavedJobs())
      }),

    // The Save button: no AI needed, so it is instant.
    saveJob: (jobId: string) =>
      run(async () => {
        if (chatId) setSavedJobs(await api.saveJob(chatId, jobId))
      }),

    removeJob: (id: string) => run(async () => setSavedJobs(await api.removeJob(id))),
    updateJob: (...args: Parameters<typeof api.updateJob>) => run(async () => setSavedJobs(await api.updateJob(...args))),
    writeLetter: (id: string) => run(async () => setSavedJobs(await api.writeLetter(id))),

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
