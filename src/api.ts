// All calls to the FastAPI backend (job-agent/api.py) are in this file.

export type Job = {
  id: string // short id inside one chat, for example "J1"
  uid: string // the real id, the same as SavedJob.id
  title: string
  company: string
  place: string // which searched place it was found in, for example "India"
  location: string
  remote: boolean
  experience: string
  skills: string[]
  posted: string
  source: string
  apply_link: string
}

export type JobStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected'

export type SavedJob = {
  id: string
  title: string
  company: string
  location: string
  apply_link: string
  score: number | null // null: saved before it was scored
  status: JobStatus
  cover_letter: string // '' if there is none yet
  reason: string
}

// What a tool returns. Which fields are filled depends on the tool.
export type ToolOutput = {
  error?: string
  jobs?: Job[]
  searched?: Record<string, number> // place -> how many jobs it had
  match_score?: number
  matching_skills?: string[]
  missing_skills?: string[]
  status?: string
}

export type ToolStep = {
  type: 'tool'
  name: string
  input: Record<string, string>
  output: ToolOutput
}

export type Step = ToolStep | { type: 'user' | 'answer'; text: string }

export type Chat = {
  status: 'ready' | 'working' | 'waiting_approval' | 'failed'
  steps: Step[]
  approval: { name: string; input: Record<string, string> } | null
  error: string | null
}

export type ChatInfo = { id: string; title: string }

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// ---------- Login ----------
// The token proves who we are. It stays in the browser, so a refresh does not log you out.
export type Session = { token: string; email: string; name?: string }
const STORAGE_KEY = 'job-agent-session'

// The chat that is open in this browser tab, so a refresh shows it again.
const CHAT_KEY = 'job-agent-chat'
export const loadOpenChat = () => sessionStorage.getItem(CHAT_KEY)
export const saveOpenChat = (id: string | null) =>
  id ? sessionStorage.setItem(CHAT_KEY, id) : sessionStorage.removeItem(CHAT_KEY)

export function loadSession(): Session | null {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
}

let loginExpired = () => {}

export function onLoginExpired(action: () => void) {
  loginExpired = action
  return () => {
    loginExpired = () => {}
  }
}

export const logIn = (email: string, password: string) => startSession('/login', { email, password })
export const signUp = (name: string, email: string, password: string) =>
  startSession('/signup', { name, email, password })

async function startSession(path: string, data: object) {
  const session = await post<Session>(path, data)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  return session
}

export function logOut() {
  post('/logout').catch(() => {}) // the request already holds the token, so we can forget it now
  saveOpenChat(null)
  localStorage.removeItem(STORAGE_KEY)
}

// ---------- Requests ----------
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers)
  const token = loadSession()?.token
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`/api${path}`, { ...options, headers }).catch(() => null)
  const body = await response?.json().catch(() => null)
  if (!response || body === null || body === undefined) {
    throw new ApiError('Cannot reach the backend. Check that it is running on port 8000.', 0)
  }
  if (response.status === 401 && token === loadSession()?.token) {
    localStorage.removeItem(STORAGE_KEY)
    loginExpired()
  }
  if (!response.ok) {
    const message = typeof body.detail === 'string' ? body.detail : 'The backend did not accept this request.'
    throw new ApiError(message, response.status)
  }
  return body
}

const post = <T>(path: string, data: object = {}) => send<T>('POST', path, data)

function send<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, data: object) {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export const createChat = async () => (await post<{ chat_id: string }>('/chats')).chat_id
export const listChats = () => request<ChatInfo[]>('/chats')
export const deleteChat = (id: string) => request(`/chats/${id}`, { method: 'DELETE' })

export const readResume = async () => (await request<{ name: string | null }>('/resume')).name
export const deleteResume = () => request('/resume', { method: 'DELETE' })
export async function saveResume(file: File) {
  const form = new FormData()
  form.append('resume', file)
  return (await request<{ name: string }>('/resume', { method: 'POST', body: form })).name
}

export const readChat = (id: string) => request<Chat>(`/chats/${id}`)
export const sendMessage = (id: string, text: string) => post<Chat>(`/chats/${id}/messages`, { text })
export const sendApproval = (id: string, approved: boolean) => post<Chat>(`/chats/${id}/approval`, { approved })
export const retryChat = (id: string) => post<Chat>(`/chats/${id}/retry`)
export const readSavedJobs = () => request<SavedJob[]>('/saved-jobs')
export const saveJob = (chatId: string, jobId: string) => post<SavedJob[]>(`/chats/${chatId}/jobs/${jobId}/save`)
const savedJob = (id: string) => `/saved-jobs/${encodeURIComponent(id)}`
export const removeJob = (id: string) => request<SavedJob[]>(savedJob(id), { method: 'DELETE' })
export const updateJob = (id: string, change: { status?: JobStatus; cover_letter?: string }) =>
  send<SavedJob[]>('PATCH', savedJob(id), change)
export const writeLetter = (id: string) => post<SavedJob[]>(`${savedJob(id)}/cover-letter`)
export const readLocations = () => request<string[]>('/locations')
export const saveLocations = (locations: string[]) => send<string[]>('PUT', '/locations', { locations })
