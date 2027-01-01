import type { Job, ToolOutput, ToolStep } from './api'
import { Icon } from './Icon'
import type { IconName } from './Icon'

type Jobs = Map<string, Job>
type Reports = Map<string, ToolOutput>

const ICONS: Record<string, IconName> = {
  read_resume: 'resume',
  search_jobs: 'search',
  match_score: 'score',
  save_job: 'save',
}

function jobName(jobs: Jobs, id: string) {
  const job = jobs.get(id?.toUpperCase())
  return job ? `${job.title}, ${job.company}` : `job ${id}`
}

// A plain-English title for each tool call.
function describe({ name, input, output }: ToolStep, jobs: Jobs) {
  if (name === 'read_resume') return 'Read your resume'
  if (name === 'search_jobs') {
    const count = output.jobs?.length ?? 0
    // With several places, show the count of each one, for example "Bhilai (0), Raipur (2)".
    const places = Object.entries(output.searched ?? {})
    const where = places.length > 1 ? places.map(([place, found]) => `${place} (${found})`).join(', ') : places[0]?.[0]
    const search = `“${input.role}”${where ? ` in ${where}` : ''}`
    return output.error ? `Could not search ${search}` : `Searched ${search}: ${count} ${count === 1 ? 'job' : 'jobs'} found`
  }
  if (name === 'match_score') return `${output.error ? 'Could not score' : 'Scored'} ${jobName(jobs, input.job_id)}`
  if (name === 'save_job') {
    const done = output.error ? 'Did not save' : output.status === 'already saved' ? 'Already saved' : 'Saved'
    return `${done} ${jobName(jobs, input.job_id)}`
  }
  return name
}

// Under a search: which of the jobs found did the agent pick to score?
function PickedJobs({ found, results }: { found: Job[]; results: Reports }) {
  const picked = found.filter((job) => results.has(job.id))
  if (picked.length === 0) return null
  const others = found.length - picked.length
  return (
    <p className="detail">
      Picked to score: <b>{picked.map((job) => job.title).join(', ')}</b>
      {others > 0 && ` (${others} not picked)`}
    </p>
  )
}

// Inside an opened search: every job found, with its score.
function FoundJobs({ found, results }: { found: Job[]; results: Reports }) {
  return (
    <ul className="found">
      {found.map((job) => (
        <li key={job.id}>
          <span>{job.title}, {job.company}, {job.location}</span>
          {results.has(job.id) ? <b>{results.get(job.id)?.match_score}/100</b> : <span>Not picked</span>}
        </li>
      ))}
    </ul>
  )
}

// One thing the agent did. Open it to see exactly what went in and came out.
function ToolItem({ step, jobs, results }: { step: ToolStep; jobs: Jobs; results: Reports }) {
  const { input, output } = step
  // This message is written for the LLM. The title already tells the user "Did not save".
  const declined = output.error?.startsWith('The user said no')
  return (
    <li className="tool">
      <span className="tool-icon">
        <Icon name={ICONS[step.name] ?? 'compass'} />
      </span>
      <div>
        <details>
          <summary>
            <span className="tool-title">{describe(step, jobs)}</span>
            {output.match_score !== undefined && <b>{output.match_score}/100</b>}
            <Icon name="chevron" />
          </summary>
          {output.jobs && <FoundJobs found={output.jobs} results={results} />}
          <p className="detail">
            The LLM asked for <code>{step.name}</code> with:
          </p>
          <pre>{JSON.stringify(input, null, 2)}</pre>
          <p className="detail">Our Python code returned:</p>
          <pre>{JSON.stringify(output, null, 2)}</pre>
        </details>
        {output.jobs && <PickedJobs found={output.jobs} results={results} />}
        {output.error && !declined && <p className="detail">{output.error}</p>}
      </div>
    </li>
  )
}

type Props = { tools: ToolStep[]; jobs: Jobs; results: Reports; working: boolean }

// The agent's steps as a timeline: open while it works, folded away when it is done.
export function AgentSteps({ tools, jobs, results, working }: Props) {
  if (tools.length === 0 && !working) return null
  return (
    <details className="agent-steps" open={working}>
      <summary>
        <Icon name="chevron" />
        {working ? 'The agent is working' : `How the agent worked: ${tools.length} ${tools.length === 1 ? 'step' : 'steps'}`}
      </summary>
      <ol>
        {tools.map((step, index) => (
          <ToolItem key={index} step={step} jobs={jobs} results={results} />
        ))}
        {working && (
          <li className="tool working">
            <span className="tool-icon">
              <Icon name="compass" />
            </span>
            <p>Deciding the next step. A full search can take a minute.</p>
          </li>
        )}
      </ol>
    </details>
  )
}
