import type { Job, Step, ToolOutput, ToolStep } from './api'

// One question, everything the agent did for it, and the answer.
export type Turn = {
  question: string
  tools: ToolStep[]
  results: Map<string, ToolOutput> // job id -> its score report
  answer: string
}

// The backend sends one flat list of steps. Grouping it by question makes it easy to show.
export function groupTurns(steps: Step[]) {
  const turns: Turn[] = []
  for (const step of steps) {
    if (step.type === 'user') {
      turns.push({ question: step.text, tools: [], results: new Map(), answer: '' })
      continue
    }
    const turn = turns[turns.length - 1]
    if (!turn) continue
    if (step.type === 'tool') {
      turn.tools.push(step)
      if (step.output.match_score !== undefined) turn.results.set(step.input.job_id.toUpperCase(), step.output)
    } else {
      turn.answer = step.text
    }
  }
  return turns
}

// The backend uses job ids like "J2". Search results tell us their titles.
export function findJobs(steps: Step[]) {
  const jobs = new Map<string, Job>()
  for (const step of steps) {
    if (step.type === 'tool') step.output.jobs?.forEach((job) => jobs.set(job.id, job))
  }
  return jobs
}
