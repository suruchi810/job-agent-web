// All calls to the FastAPI backend (job-agent/api.py) are in this file.

export type Job = {
  id: string
  title: string
  location: string
  experience: string
  skills: string[]
}

export type SavedJob = {
  id: string
  title: string
  location: string
  score: number
  reason: string
}

// What a tool returns. Which fields are filled depends on the tool.
export type ToolOutput = {
  error?: string
  jobs?: Job[]
  match_type?: string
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

function post<T>(path: string, data: object = {}) {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function createChat(resume: File | null) {
  const form = new FormData()
  if (resume) form.append('resume', resume)
  const options = resume ? { method: 'POST', body: form } : { method: 'POST' }
  return (await request<{ chat_id: string }>('/chats', options)).chat_id
}

export const readChat = (id: string) => request<Chat>(`/chats/${id}`)
export const sendMessage = (id: string, text: string) => post<Chat>(`/chats/${id}/messages`, { text })
export const sendApproval = (id: string, approved: boolean) => post<Chat>(`/chats/${id}/approval`, { approved })
export const retryChat = (id: string) => post<Chat>(`/chats/${id}/retry`)
export const readSavedJobs = () => request<SavedJob[]>('/saved-jobs')
