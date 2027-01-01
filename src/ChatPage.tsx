import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AgentSteps } from './AgentSteps'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Results } from './Results'
import { Sidebar } from './Sidebar'
import { findJobs, groupTurns } from './turns'
import { useAgentChat } from './useAgentChat'

const EXAMPLES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'score', title: 'Find my best match', text: 'Bhilai mein mere resume ke liye best job dhoondo aur save karo' },
  { icon: 'search', title: 'Look around', text: 'Which Python jobs are there in Raipur?' },
  { icon: 'resume', title: 'Plan what to learn', text: 'Which skills should I learn for the React Native jobs?' },
]

export function ChatPage({ name, onLogout }: { name: string; onLogout: () => void }) {
  const { chat, resume, savedJobs, error, sending, ...actions } = useAgentChat()
  const [text, setText] = useState('')
  const [menuOpen, setMenuOpen] = useState(false) // only used on small screens
  const endRef = useRef<HTMLDivElement>(null)

  const jobs = findJobs(chat.steps)
  const turns = groupTurns(chat.steps)
  const canSend = chat.status === 'ready' && !sending
  const wanted = chat.approval?.input
  const wantedJob = wanted && jobs.get(wanted.job_id?.toUpperCase())

  // Keep the newest step in view.
  useEffect(() => {
    if (chat.steps.length > 0) endRef.current?.scrollIntoView({ block: 'end' })
  }, [chat.steps.length, chat.status])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  async function send(message: string) {
    if (!canSend || !message.trim()) return
    if (await actions.send(message.trim())) setText('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    send(text)
  }

  // Enter sends, Shift+Enter makes a new line. isComposing: Enter may only be choosing a Hindi keyboard suggestion.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send(text)
    }
  }

  return (
    <div className={menuOpen ? 'shell menu-open' : 'shell'}>
      <div className="topbar">
        <button
          className="icon-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} />
        </button>
        <span>Job Agent</span>
      </div>
      <div className="backdrop" onClick={() => setMenuOpen(false)} />

      <Sidebar
        name={name}
        resume={resume}
        savedJobs={savedJobs}
        locked={chat.status === 'working' || sending}
        canStartNew={chat.steps.length > 0}
        onNewChat={() => {
          actions.newChat()
          setMenuOpen(false)
        }}
        onChooseResume={async (file) => {
          const worked = await actions.chooseResume(file)
          setMenuOpen(false) // on a phone, show the new chat or the error
          return worked
        }}
        onLogout={onLogout}
      />

      <main>
        <div className="scroll" aria-live="polite">
          <div className="column">
            {turns.length === 0 && (
              <section className="welcome">
                <h2>Find the job that fits your resume</h2>
                <p>
                  The agent reads your resume, searches the demo job list and scores the best matches. It asks you before
                  it saves anything.
                </p>
                <ul>
                  {EXAMPLES.map((example) => (
                    <li key={example.title}>
                      <button onClick={() => send(example.text)} disabled={!canSend}>
                        <Icon name={example.icon} />
                        <b>{example.title}</b>
                        <span>{example.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {turns.map((turn, index) => {
              const isLast = index === turns.length - 1
              const working = isLast && chat.status === 'working'
              const showResults = turn.answer !== '' || (isLast && chat.status === 'waiting_approval')
              return (
                <article key={index} className="turn">
                  <p className="user">{turn.question}</p>
                  <AgentSteps tools={turn.tools} jobs={jobs} results={turn.results} working={working} />
                  {showResults && <Results jobs={jobs} results={turn.results} />}
                  {turn.answer && (
                    <div className="answer">
                      <Markdown remarkPlugins={[remarkGfm]}>{turn.answer}</Markdown>
                    </div>
                  )}
                </article>
              )
            })}

            {wanted && (
              <section className="approval">
                <div>
                  <h2>Save {wantedJob ? `${wantedJob.title}, ${wantedJob.location}` : `job ${wanted.job_id}`}?</h2>
                  <p>{wanted.reason}</p>
                </div>
                <div className="actions">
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
                <div>
                  <h2>The agent had to stop</h2>
                  <p>{chat.error} Your chat is still here.</p>
                </div>
                <button className="button" onClick={actions.retry} disabled={sending}>
                  Continue
                </button>
              </section>
            )}
            <div ref={endRef} className="end" />
          </div>
        </div>

        <form className="composer" onSubmit={submit}>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="composer-box">
            <textarea
              rows={1}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
              placeholder={chat.status === 'waiting_approval' ? 'Answer the question above first' : 'Ask about jobs'}
              aria-label="Your message"
              maxLength={2000}
            />
            <button className="send" disabled={!canSend || !text.trim()} aria-label="Send">
              <Icon name="send" />
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
