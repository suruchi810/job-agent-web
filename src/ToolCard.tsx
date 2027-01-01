import type { Job, ToolStep } from './api'

type Jobs = Map<string, Job>
type Scores = Map<string, number>

function jobName(jobs: Jobs, id: string) {
  const job = jobs.get(id?.toUpperCase())
  return job ? `${job.title}, ${job.location}` : `job ${id}`
}

// A plain-English title for each tool call.
function describe({ name, input, output }: ToolStep, jobs: Jobs) {
  if (name === 'read_resume') return 'Read your resume'
  if (name === 'search_jobs') {
    const count = output.jobs?.length ?? 0
    // The backend says "some words only" when no job has every word of the search.
    const kind = output.match_type === 'some words only' ? 'similar ' : ''
    return `Searched “${input.keyword}”: ${count} ${kind}${count === 1 ? 'job' : 'jobs'} found`
  }
  if (name === 'match_score') return `${output.error ? 'Could not score' : 'Scored'} ${jobName(jobs, input.job_id)}`
  if (name === 'save_job') {
    const done = output.error ? 'Did not save' : output.status === 'already saved' ? 'Already saved' : 'Saved'
    return `${done} ${jobName(jobs, input.job_id)}`
  }
  return name
}

export function ScoreBar({ score }: { score: number }) {
  return (
    <span className="score">
      <span className="score-track" aria-hidden="true">
        <span style={{ width: `${score}%` }} />
      </span>
      <b>{score}</b>
      <span className="score-max">/100</span>
    </span>
  )
}

// Under a search: which of the jobs found did the agent pick to score?
function PickedJobs({ found, scores }: { found: Job[]; scores: Scores }) {
  const picked = found.filter((job) => scores.has(job.id))
  if (picked.length === 0) return null
  const others = found.length - picked.length
  return (
    <p className="detail">
      Picked to score: <b>{picked.map((job) => `${job.title}, ${job.location}`).join(' · ')}</b>
      {others > 0 && ` (${others} not picked)`}
    </p>
  )
}

// Inside an opened search: every job found, with its score.
function FoundJobs({ found, scores }: { found: Job[]; scores: Scores }) {
  return (
    <ul className="found">
      {found.map((job) => (
        <li key={job.id}>
          <span>{job.title}, {job.location}</span>
          {scores.has(job.id) ? <b>{scores.get(job.id)}/100</b> : <span className="note">Not picked</span>}
        </li>
      ))}
    </ul>
  )
}

// Before the answer: all scored jobs together, best first.
export function Ranking({ jobs, scores }: { jobs: Jobs; scores: Scores }) {
  const ranked = [...scores].sort((a, b) => b[1] - a[1])
  const top = ranked[0][1]
  return (
    <li className="ranking">
      <h2>{ranked.length} jobs compared</h2>
      <ol>
        {ranked.map(([id, score]) => (
          <li key={id} className={score === top ? 'top' : ''}>
            <span>
              {jobName(jobs, id)}
              {score === top && <em>Highest score</em>}
            </span>
            <ScoreBar score={score} />
          </li>
        ))}
      </ol>
    </li>
  )
}

// One thing the agent did. Open it to see exactly what went in and came out.
export function ToolCard({ step, jobs, scores }: { step: ToolStep; jobs: Jobs; scores: Scores }) {
  const { input, output } = step
  // This message is written for the LLM. The title already tells the user "Did not save".
  const declined = output.error?.startsWith('The user said no')
  return (
    <li className={output.error ? 'tool failed' : 'tool'}>
      <details>
        <summary>
          <span className="tool-title">{describe(step, jobs)}</span>
          {output.match_score !== undefined && <ScoreBar score={output.match_score} />}
        </summary>
        {output.jobs && <FoundJobs found={output.jobs} scores={scores} />}
        <p className="tool-call">
          The LLM asked for <code>{step.name}</code> with:
        </p>
        <pre>{JSON.stringify(input, null, 2)}</pre>
        <p className="tool-call">Our Python code returned:</p>
        <pre>{JSON.stringify(output, null, 2)}</pre>
      </details>
      {output.jobs && <PickedJobs found={output.jobs} scores={scores} />}
      {output.missing_skills && output.missing_skills.length > 0 && (
        <p className="detail">Missing: {output.missing_skills.join(', ')}</p>
      )}
      {output.error && !declined && <p className="detail">{output.error}</p>}
    </li>
  )
}
