import type { SavedJob } from './api'
import { Icon } from './Icon'
import { ResumeCard } from './ResumeCard'
import { ScoreRing } from './Results'

type Props = {
  name: string
  resume: File | null
  savedJobs: SavedJob[]
  locked: boolean
  canStartNew: boolean
  onNewChat: () => void
  onChooseResume: (file: File | null) => Promise<boolean>
  onLogout: () => void
}

export function Sidebar({ name, resume, savedJobs, locked, canStartNew, ...actions }: Props) {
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

      <ResumeCard resume={resume} locked={locked} onChoose={actions.onChooseResume} />

      <section className="saved-section">
        <h2>Saved jobs</h2>
        {savedJobs.length === 0 && <p className="side-note">Jobs you approve will appear here.</p>}
        <ul className="saved">
          {savedJobs.map((job) => (
            <li key={job.id}>
              <ScoreRing score={job.score} />
              <div>
                <b>{job.title}</b>
                <p>{job.location}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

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
