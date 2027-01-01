import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AgentSteps } from './AgentSteps'
import { Icon } from './Icon'
import type { IconName } from './Icon'
import { Results } from './Results'
import { SavedPage } from './SavedPage'
import { Sidebar } from './Sidebar'
import { findJobs, groupTurns } from './turns'
import { useAgentChat } from './useAgentChat'
import { useVoiceInput } from './useVoiceInput'

const MAX_LENGTH = 2000

const EXAMPLES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'score', title: 'Find my best match', text: 'Mere resume ke liye best job dhoondo aur save karo' },
  { icon: 'search', title: 'Look around', text: 'Which Python jobs are there in Raipur?' },
  { icon: 'resume', title: 'Plan what to learn', text: 'Which skills should I learn for the React Native jobs?' },
]

export function ChatPage({ name, onLogout }: { name: string; onLogout: () => void }) {
  const { chat, chatId, chats, resume, savedJobs, error, sending, ...actions } = useAgentChat()
  const [text, setText] = useState('')
  const [menuOpen, setMenuOpen] = useState(false) // only used on small screens
  const [savedOpen, setSavedOpen] = useState(false) // show the saved jobs page instead of the chat
  const endRef = useRef<HTMLDivElement>(null)
  const typedRef = useRef('') // the text that was in the box before the user started speaking
  const voice = useVoiceInput((spoken) => {
    setText([typedRef.current, spoken.trim()].filter(Boolean).join(' ').slice(0, MAX_LENGTH))
  })

  const jobs = findJobs(chat.steps)
  const turns = groupTurns(chat.steps)
  const savedIds = new Set(savedJobs.map((job) => job.id))
  const canSend = chat.status === 'ready' && !sending
  const wanted = chat.approval?.input
  const wantedJob = wanted && jobs.get(wanted.job_id?.toUpperCase())

  // Keep the newest step in view.
  useEffect(() => {
    if (chat.steps.length > 0) endRef.current?.scrollIntoView({ block: 'end' })
  }, [chat.steps.length, chat.status, savedOpen])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  async function send(message: string) {
    if (!canSend || !message.trim()) return
    voice.cancel()
    if (await actions.send(message.trim())) setText('')
  }

  function toggleVoice() {
    if (voice.listening) return voice.stop()
    typedRef.current = text.trim()
    voice.start()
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
        chats={chats}
        chatId={chatId}
        resume={resume}
        savedCount={savedJobs.length}
        savedOpen={savedOpen}
        locked={chat.status === 'working' || sending}
        canStartNew={chat.steps.length > 0 || savedOpen}
        onNewChat={() => {
          actions.newChat()
          setSavedOpen(false)
          setMenuOpen(false)
        }}
        onOpenChat={(id) => {
          actions.openChat(id)
          setSavedOpen(false)
          setMenuOpen(false)
        }}
        onDeleteChat={actions.deleteChat}
        onOpenSaved={() => {
          voice.cancel()
          setSavedOpen(true)
          setMenuOpen(false)
        }}
        onDeleteResume={actions.deleteResume}
        onChooseResume={async (file) => {
          const worked = await actions.chooseResume(file)
          if (worked) setSavedOpen(false)
          setMenuOpen(false) // on a phone, show the new chat or the error
          return worked
        }}
        onLogout={onLogout}
      />

      <main>
        {savedOpen ? (
          <SavedPage
            jobs={savedJobs}
            error={error}
            busy={sending}
            onUpdate={actions.updateJob}
            onWriteLetter={actions.writeLetter}
            onRemove={actions.removeJob}
          />
        ) : (
          <>
            <div className="scroll" aria-live="polite">
              <div className="column">
                {turns.length === 0 && (
                  <section className="welcome">
                    <h2>Find the job that fits your resume</h2>
                    <p>
                      The agent reads your resume, looks for real jobs in your locations, in the order you choose, and
                      scores the best matches. It asks you before it saves anything.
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
                      {showResults && (
                        <Results jobs={jobs} turn={turn} savedIds={savedIds} disabled={sending} onSave={actions.saveJob} />
                      )}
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
                      <h2>Save {wantedJob ? `${wantedJob.title}, ${wantedJob.company}` : `job ${wanted.job_id}`}?</h2>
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
              {voice.error && <p className="error" role="alert">{voice.error}</p>}
              <div className="composer-box">
                <textarea
                  rows={1}
                  value={text}
                  onChange={(event) => {
                    voice.cancel() // typing takes over from speaking
                    setText(event.target.value)
                  }}
                  onKeyDown={onKeyDown}
                  placeholder={
                    voice.listening
                      ? 'Listening…'
                      : chat.status === 'waiting_approval'
                        ? 'Answer the question above first'
                        : 'Ask about jobs'
                  }
                  aria-label="Your message"
                  maxLength={MAX_LENGTH}
                />
                {voice.supported && (
                  <button
                    type="button"
                    className={voice.listening ? 'mic listening' : 'mic'}
                    onClick={toggleVoice}
                    aria-label={voice.listening ? 'Stop voice typing' : 'Speak your message'}
                    title={voice.listening ? 'Stop voice typing' : 'Speak your message'}
                  >
                    <Icon name={voice.listening ? 'stop' : 'mic'} />
                  </button>
                )}
                <button className="send" disabled={!canSend || !text.trim()} aria-label="Send">
                  <Icon name="send" />
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  )
}
