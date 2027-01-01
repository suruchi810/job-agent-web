import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { Icon } from './Icon'

type Props = {
  resume: string | null // the file name; null means the sample
  locked: boolean
  onChoose: (file: File) => Promise<boolean>
  onDelete: () => void
}

const DELETE_QUESTION = 'Delete your resume? The chats and cover letters made from it are deleted too. Your saved jobs stay.'

// Shows which resume the agent is using. A new one can be picked or dropped here.
export function ResumeCard({ resume, locked, onChoose, onDelete }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)

  async function choose(file: File | undefined) {
    if (!file || locked) return
    setUploading(true)
    await onChoose(file)
    setUploading(false)
  }

  function onDrop(event: DragEvent) {
    event.preventDefault() // otherwise the browser would open the PDF
    setDragging(false)
    choose(event.dataTransfer.files[0])
  }

  let note = 'Made-up, for trying the app'
  if (resume) note = 'Saved in your account'
  if (uploading) note = 'Reading the PDF'

  return (
    <section
      className={`resume-card${dragging ? ' dragging' : ''}${uploading ? ' uploading' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(!locked)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      <h2>Resume</h2>
      <div className="resume-file">
        <span className="resume-sheet">
          <Icon name="resume" />
        </span>
        <div>
          <b className="file" title={resume ?? undefined}>{resume ?? 'Sample resume'}</b>
          <p role="status">{note}</p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = '' // so the same file can be chosen again
          choose(file)
        }}
      />
      <button className="side-button" onClick={() => inputRef.current?.click()} disabled={locked}>
        <Icon name="upload" />
        {resume ? 'Change PDF' : 'Use your own PDF'}
      </button>
      {resume && (
        <button className="resume-reset" onClick={() => window.confirm(DELETE_QUESTION) && onDelete()} disabled={locked}>
          Delete my resume
        </button>
      )}
      <p className="side-note">
        {dragging ? 'Drop the PDF to use it.' : 'Or drop a PDF here, up to 5 MB. Its text is saved in your account and sent to Groq.'}
      </p>
    </section>
  )
}
