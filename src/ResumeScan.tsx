import { useEffect, useRef, useState } from 'react'
import { ScoreRing } from './Results'

const SECTIONS = 4 // summary, experience, education, skills
// Each job's score after 0, 1, 2, 3 and 4 sections have been read.
const JOBS = [
  { title: 'React.js Developer', place: 'Bhilai', scores: [0, 32, 45, 49, 66] },
  { title: 'React Native Developer', place: 'Raipur', scores: [0, 36, 64, 68, 86] },
  { title: 'Data Analyst', place: 'Raipur', scores: [0, 4, 8, 15, 31] },
]
const BEST = 1
const DONE = SECTIONS + 1 // step 0: start, 1-4: sections read, 5: best match shown

const wantsLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A beam reads the resume. Each skill it finds raises the job scores, until the best match is clear.
export function ResumeScan() {
  const [step, setStep] = useState(() => (wantsLessMotion() ? DONE : 0))
  const [playing, setPlaying] = useState(() => !wantsLessMotion())
  const done = step === DONE
  const sectionsRead = Math.min(step, SECTIONS)
  const [sectionsScored, setSectionsScored] = useState(sectionsRead)

  // The scores change only after the beam has passed the section.
  useEffect(() => {
    const timer = setTimeout(() => setSectionsScored(sectionsRead), sectionsRead === 0 ? 0 : 850)
    return () => clearTimeout(timer)
  }, [sectionsRead])

  // Move the beam to the bottom of the section being read. Sections have different heights, so we measure.
  const paperRef = useRef<HTMLDivElement>(null)
  const beamRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const section = paperRef.current?.querySelectorAll('section')[Math.max(0, sectionsRead - 1)]
    if (!section || !beamRef.current) return
    const top = section.offsetTop + (sectionsRead === 0 ? 0 : section.offsetHeight)
    beamRef.current.style.top = `${top}px`
  }, [sectionsRead])

  useEffect(() => {
    if (!playing) return
    const wait = done ? 4500 : step === 0 ? 700 : 1400
    const timer = setTimeout(() => setStep(done ? 0 : step + 1), wait)
    return () => clearTimeout(timer)
  }, [playing, step, done])

  const sectionClass = (number: number) => (number <= sectionsRead ? 'read' : '')

  return (
    <figure className={done ? 'scan done' : 'scan'}>
      <div className="scan-scene" aria-hidden="true">
        <div className="paper" ref={paperRef}>
          <p className="paper-name">Priya Sharma</p>
          <p className="paper-contact">
            <u>Email</u> | <u>LinkedIn</u> | <u>Portfolio</u>
          </p>
          <section className={sectionClass(1)}>
            <p>
              App developer with hands-on experience in <mark>React.js</mark> and <mark>React Native</mark>, building fast
              and reliable apps.
            </p>
          </section>
          <section className={sectionClass(2)}>
            <h3>Experience</h3>
            <p className="paper-row">
              <b>App Developer</b>
              <span>2025 – Present</span>
            </p>
            <i>Sample Apps (Onsite)</i>
            <ul>
              <li>
                Built an app for <mark>Android and iOS</mark>
              </li>
              <li>
                Added <mark>push notifications</mark>
              </li>
              <li>
                Connected screens to <mark>REST APIs</mark>
              </li>
            </ul>
          </section>
          <section className={sectionClass(3)}>
            <h3>Education</h3>
            <p className="paper-row">
              <b>
                B.Tech, <mark>Computer Science</mark>
              </b>
              <span>2021 – 2025</span>
            </p>
          </section>
          <section className={sectionClass(4)}>
            <h3>Skills</h3>
            <p>
              <b>Languages:</b> <mark>JavaScript</mark>, Java
            </p>
            <p>
              <b>Tools:</b> <mark>Git</mark>, Firebase
            </p>
            <p>
              <b>Databases:</b> <mark>SQL</mark>, MongoDB
            </p>
          </section>
          <div ref={beamRef} className={step === 0 ? 'beam start' : 'beam'} />
        </div>
        <div className="matches">
          {JOBS.map((job, index) => (
            <div key={job.title} className={index === BEST ? 'match best' : 'match'}>
              <ScoreRing score={job.scores[sectionsScored]} />
              <div>
                <b>{job.title}</b>
                <p>{done && index === BEST ? 'Best match' : job.place}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <figcaption>
        Example with a made-up resume and jobs
        <button type="button" onClick={() => setPlaying(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </figcaption>
    </figure>
  )
}
