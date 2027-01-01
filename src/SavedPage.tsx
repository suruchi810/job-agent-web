import { useState } from 'react'
import type { JobStatus, SavedJob } from './api'
import { CoverLetter } from './CoverLetter'
import { ApplyLink, ScoreRing } from './Results'

const STATUSES: JobStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected']

type Props = {
  jobs: SavedJob[]
  error: string
  busy: boolean
  onUpdate: (id: string, change: { status?: JobStatus; cover_letter?: string }) => Promise<boolean>
  onWriteLetter: (id: string) => Promise<boolean>
  onRemove: (id: string) => void
}

// The application tracker: every saved job with its status and cover letter.
export function SavedPage({ jobs, error, busy, onUpdate, onWriteLetter, onRemove }: Props) {
  const [filter, setFilter] = useState<JobStatus | 'All'>('All')
  const [openId, setOpenId] = useState<string | null>(null) // the job whose letter is open

  const count = (status: JobStatus) => jobs.filter((job) => job.status === status).length
  const shown = jobs.filter((job) => filter === 'All' || job.status === filter)

  return (
    <div className="scroll">
      <div className="column saved-page">
        <h2>Saved jobs</h2>
        {jobs.length === 0 ? (
          <p>Nothing saved yet. Ask the agent for jobs and press Save next to one you like.</p>
        ) : (
          <div className="filters" role="group" aria-label="Show jobs by status">
            <button aria-pressed={filter === 'All'} onClick={() => setFilter('All')}>
              All {jobs.length}
            </button>
            {STATUSES.map((status) => (
              <button key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
                {status} {count(status)}
              </button>
            ))}
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {jobs.length > 0 && shown.length === 0 && <p>No jobs with the status “{filter}”.</p>}
        <ul>
          {shown.map((job) => (
            <li key={job.id} className="saved-job">
              <div className="saved-head">
                {job.score === null ? <span className="not-scored">Not scored</span> : <ScoreRing score={job.score} />}
                <div>
                  <h3>{job.title}</h3>
                  <p>{[job.company, job.location].filter(Boolean).join(' · ')}</p>
                </div>
                <select
                  className={`status ${job.status.toLowerCase()}`}
                  value={job.status}
                  disabled={busy}
                  aria-label={`Status of ${job.title}`}
                  onChange={(event) => onUpdate(job.id, { status: event.target.value as JobStatus })}
                >
                  {STATUSES.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="job-actions">
                <ApplyLink job={job} />
                <button
                  className="save"
                  aria-expanded={openId === job.id}
                  onClick={() => setOpenId(openId === job.id ? null : job.id)}
                >
                  Cover letter
                </button>
                <button
                  className="remove"
                  disabled={busy}
                  aria-label={`Remove ${job.title}`}
                  onClick={() =>
                    window.confirm(`Remove “${job.title}” and its cover letter from your saved jobs?`) && onRemove(job.id)
                  }
                >
                  Remove
                </button>
              </div>
              {openId === job.id && (
                <CoverLetter
                  key={job.cover_letter} // a newly written letter replaces the text in the box
                  letter={job.cover_letter}
                  busy={busy}
                  onWrite={() => onWriteLetter(job.id)}
                  onSave={(text) => onUpdate(job.id, { cover_letter: text })}
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
