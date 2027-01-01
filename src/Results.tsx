import type { Job } from './api'
import type { Turn } from './turns'

// Same limits as verdict_from_score() in the backend.
function verdict(score: number) {
  if (score >= 85) return 'Strong match'
  if (score >= 65) return 'Good match'
  if (score >= 40) return 'Partial match'
  return 'Weak match'
}

export function ScoreRing({ score, large = false }: { score: number; large?: boolean }) {
  return (
    <span className={large ? 'ring large' : 'ring'} role="img" aria-label={`Score ${score} out of 100`}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="17" />
        <circle cx="20" cy="20" r="17" pathLength="100" strokeDasharray={`${score} 100`} className="ring-value" />
      </svg>
      <b>{score}</b>
    </span>
  )
}

// Opens the real job post. The link comes from the job site, never from the LLM.
export function ApplyLink({ job }: { job?: { title: string; apply_link: string } }) {
  if (!job?.apply_link) return null
  return (
    <a className="apply" href={job.apply_link} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${job.title}`}>
      Apply
    </a>
  )
}

function Skills({ title, items, kind }: { title: string; items?: string[]; kind: 'have' | 'missing' }) {
  if (!items?.length) return null
  return (
    <div className="skills">
      <h3>{title}</h3>
      <ul>
        {items.map((skill) => (
          <li key={skill} className={kind}>{skill}</li>
        ))}
      </ul>
    </div>
  )
}

// The best job is shown large. Every other job found is listed below it, by place, in the user's order.
type Props = {
  jobs: Map<string, Job>
  turn: Turn
  savedIds: Set<string>
  disabled: boolean
  onSave: (id: string) => void
}

export function Results({ jobs, turn, savedIds, disabled, onSave }: Props) {
  const { results, tools } = turn
  const score = (id: string) => results.get(id)?.match_score ?? -1 // -1: not scored
  const searches = tools.map((tool) => tool.output)
  const found = searches.flatMap((output) => output.jobs ?? []).map((job) => job.id)
  const ids = [...new Set([...found, ...results.keys()])].sort((a, b) => score(b) - score(a))
  if (ids.length === 0) return null

  const hasScores = results.size > 0
  const topId = ids[0]
  const top = results.get(topId)
  const topScore = score(topId)
  const topJob = jobs.get(topId)
  const others = hasScores ? ids.slice(1) : ids
  const tie = results.size > 1 && score(ids[1]) === topScore

  const placeOf = (id: string) => jobs.get(id)?.place ?? 'Other'
  const places = new Set([...searches.flatMap((output) => Object.keys(output.searched ?? {})), ...others.map(placeOf)])
  const groups = [...places]
    .map((place) => ({ place, ids: others.filter((id) => placeOf(id) === place) }))
    .filter((group) => group.ids.length > 0)

  const details = (id: string) => {
    const job = jobs.get(id)
    if (!job) return ''
    const experience = job.experience === 'Not mentioned' ? '' : job.experience
    return [job.company, job.location, job.remote && 'Remote', experience].filter(Boolean).join(' · ')
  }

  const actions = (job?: Job) => {
    if (!job) return null
    const saved = savedIds.has(job.uid)
    return (
      <div className="job-actions">
        <button
          className="save"
          onClick={() => onSave(job.id)}
          disabled={saved || disabled}
          aria-label={`${saved ? 'Saved' : 'Save'} ${job.title}`}
        >
          {saved ? 'Saved' : 'Save'}
        </button>
        <ApplyLink job={job} />
      </div>
    )
  }

  return (
    <section className="results">
      {top && (
        <>
          <div className="top-job">
            <ScoreRing score={topScore} large />
            <div>
              <h2>{topJob?.title ?? `Job ${topId}`}</h2>
              <p>{details(topId)}</p>
              <p className="verdict">
                {verdict(topScore)}
                {results.size > 1 && (tie ? ', joint highest score' : `, highest of ${results.size} scored jobs`)}
              </p>
              {topJob && <p className="posted">Posted {topJob.posted}{topJob.source && ` on ${topJob.source}`}</p>}
            </div>
            {actions(topJob)}
          </div>
          <Skills title="You have" items={top.matching_skills} kind="have" />
          <Skills title="Still missing" items={top.missing_skills} kind="missing" />
        </>
      )}
      {groups.map((group) => (
        <div key={group.place} className="other-jobs">
          <h3>{hasScores ? `More in ${group.place}` : group.place}</h3>
          <ul>
            {group.ids.map((id) => (
              <li key={id}>
                {results.has(id) ? <ScoreRing score={score(id)} /> : <span className="not-scored">Not scored</span>}
                <div>
                  <b>{jobs.get(id)?.title ?? `Job ${id}`}</b>
                  <p>{details(id)}</p>
                </div>
                {actions(jobs.get(id))}
                {Boolean(results.get(id)?.missing_skills?.length) && (
                  <p className="lacks">Missing {results.get(id)?.missing_skills?.join(', ')}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
