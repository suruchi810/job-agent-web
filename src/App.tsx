import { Fragment, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Job, Step } from './api'
import { Ranking, ScoreBar, ToolCard } from './ToolCard'
import { useAgentChat } from './useAgentChat'

const EXAMPLES = [
  'Bhilai mein mere resume ke liye best job dhoondo aur save karo',
  'Which Python jobs are there in Raipur?',
  'Which skills should I learn for the React Native jobs?',
]

// The backend sends job ids like "J2". Search results tell us their titles.
function findJobs(steps: Step[]) {
  const jobs = new Map<string, Job>()
  for (const step of steps) {
    if (step.type === 'tool') step.output.jobs?.forEach((job) => jobs.set(job.id, job))
  }
  return jobs
}

// The scores from one question and its steps: everything around `index` between two user messages.
function findScores(steps: Step[], index: number) {
  let start = index
  while (start > 0 && steps[start].type !== 'user') start--
  const scores = new Map<string, number>()
  for (const step of steps.slice(start + 1)) {
    if (step.type === 'user') break
    if (step.type === 'tool' && step.output.match_score !== undefined) {
      scores.set(step.input.job_id.toUpperCase(), step.output.match_score)
    }
  }
  return scores
}

export default function App() {
  const { chat, resume, savedJobs, error, sending, ...actions } = useAgentChat()
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const jobs = findJobs(chat.steps)
  const latestScores = findScores(chat.steps, chat.steps.length - 1)
  const canSend = chat.status === 'ready' && !sending
  const locked = chat.status === 'working' || sending
  const wanted = chat.approval?.input
  const wantedJob = wanted && jobs.get(wanted.job_id?.toUpperCase())

  // Keep the newest step in view.
  useEffect(() => {
    if (chat.steps.length > 0) endRef.current?.scrollIntoView({ block: 'end' })
  }, [chat.steps.length, chat.status])

  async function send(message: string) {
    if (!canSend || !message.trim()) return
    if (await actions.send(message.trim())) setText('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    send(text)
  }

  return (
    <>
      <header>
        <h1>Job Agent</h1>
        <button className="button quiet" onClick={actions.newChat} disabled={locked || chat.steps.length === 0}>
          New chat
        </button>
      </header>

      <div className="layout">
        <main>
          <div className="steps" aria-live="polite">
            {chat.steps.length === 0 && (
              <section className="welcome">
                <h2>Find the job that fits your resume</h2>
                <p>
                  The agent reads your resume, searches the demo job list and scores the best matches. It asks you
                  before it saves anything.
                </p>
                <ul>
                  {EXAMPLES.map((example) => (
                    <li key={example}>
                      <button onClick={() => send(example)} disabled={!canSend}>
                        {example}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <ol>
              {chat.steps.map((step, index) => {
                if (step.type === 'tool') {
                  return <ToolCard key={index} step={step} jobs={jobs} scores={findScores(chat.steps, index)} />
                }
                if (step.type === 'user') return <li key={index} className="user">{step.text}</li>
                const scores = findScores(chat.steps, index)
                return (
                  <Fragment key={index}>
                    {scores.size > 1 && <Ranking jobs={jobs} scores={scores} />}
                    <li className="answer">
                      <Markdown remarkPlugins={[remarkGfm]}>{step.text}</Markdown>
                    </li>
                  </Fragment>
                )
              })}
              {wanted && latestScores.size > 1 && <Ranking jobs={jobs} scores={latestScores} />}
            </ol>

            {chat.status === 'working' && <p className="working">The agent is working. This can take a minute.</p>}

            {wanted && (
              <section className="approval">
                <h2>Save {wantedJob ? `${wantedJob.title}, ${wantedJob.location}` : `job ${wanted.job_id}`}?</h2>
                <p>{wanted.reason}</p>
                <div className="row">
                  <button className="button" onClick={() => actions.approve(true)} disabled={sending}>
                    Save job
                  </button>
                  <button className="button quiet" onClick={() => actions.approve(false)} disabled={sending}>
                    Don’t save
                  </button>
                </div>
              </section>
            )}

            {chat.status === 'failed' && (
              <section className="approval">
                <h2>The agent had to stop</h2>
                <p>{chat.error} Your chat is still here.</p>
                <button className="button" onClick={actions.retry} disabled={sending}>
                  Continue
                </button>
              </section>
            )}
            <div ref={endRef} className="end" />
          </div>

          <form onSubmit={submit}>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row">
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={chat.status === 'waiting_approval' ? 'Answer the question above first' : 'Ask about jobs'}
                aria-label="Your message"
                maxLength={2000}
              />
              <button className="button" disabled={!canSend || !text.trim()}>
                Send
              </button>
            </div>
          </form>
        </main>

        <aside>
          <section>
            <h2>Resume</h2>
            <p className="file">{resume ? resume.name : 'Sample resume (Priya Sharma)'}</p>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = '' // so the same file can be chosen again
                if (file) actions.chooseResume(file)
              }}
            />
            <div className="row">
              <button className="button quiet" onClick={() => fileRef.current?.click()} disabled={locked}>
                Upload PDF
              </button>
              {resume && (
                <button className="button quiet" onClick={() => actions.chooseResume(null)} disabled={locked}>
                  Use sample
                </button>
              )}
            </div>
            <p className="note">A new resume starts a new chat. Its text is sent to Groq to be read and scored.</p>
          </section>

          <section>
            <h2>Saved jobs</h2>
            {savedJobs.length === 0 && <p className="note">Jobs you approve will appear here.</p>}
            <ul className="saved">
              {savedJobs.map((job) => (
                <li key={job.id}>
                  <b>{job.title}</b>
                  <span>{job.location}</span>
                  <ScoreBar score={job.score} />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  )
}
