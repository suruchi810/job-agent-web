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

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options).catch(() => null)
  const body = await response?.json().catch(() => null)
  if (!response || body === null || body === undefined) {
    throw new ApiError('Cannot reach the backend. Check that it is running on port 8000.', 0)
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
