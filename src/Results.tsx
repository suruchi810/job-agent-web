import type { Job, ToolOutput } from './api'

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

// All scored jobs, best first. The top one is shown large, with its skills.
export function Results({ jobs, results }: { jobs: Map<string, Job>; results: Map<string, ToolOutput> }) {
  const ranked = [...results].sort((a, b) => (b[1].match_score ?? 0) - (a[1].match_score ?? 0))
  if (ranked.length === 0) return null

  const [[topId, top], ...others] = ranked
  const topScore = top.match_score ?? 0
  const tie = others.length > 0 && others[0][1].match_score === topScore
  const place = (id: string) => [jobs.get(id)?.location, jobs.get(id)?.experience].filter(Boolean).join(', ')

  return (
    <section className="results">
      <div className="top-job">
        <ScoreRing score={topScore} large />
        <div>
          <h2>{jobs.get(topId)?.title ?? `Job ${topId}`}</h2>
          <p>{place(topId)}</p>
          <p className="verdict">
            {verdict(topScore)}
            {others.length > 0 && (tie ? ', joint highest score' : `, highest of ${ranked.length} jobs`)}
          </p>
        </div>
      </div>
      <Skills title="You have" items={top.matching_skills} kind="have" />
      <Skills title="Still missing" items={top.missing_skills} kind="missing" />
      {others.length > 0 && (
        <ul className="other-jobs">
          {others.map(([id, report]) => (
            <li key={id}>
              <ScoreRing score={report.match_score ?? 0} />
              <div>
                <b>{jobs.get(id)?.title ?? `Job ${id}`}</b>
                <p>{place(id)}</p>
              </div>
              {report.missing_skills && report.missing_skills.length > 0 && (
                <p className="lacks">Missing {report.missing_skills.join(', ')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
