import { useState } from 'react'

type Props = {
  letter: string // the saved letter, or '' if there is none yet
  busy: boolean
  onWrite: () => Promise<boolean>
  onSave: (text: string) => Promise<boolean>
}

// Write a cover letter with AI, then edit, save and copy it.
export function CoverLetter({ letter, busy, onWrite, onSave }: Props) {
  const [text, setText] = useState(letter)
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')

  async function write() {
    if (letter && !window.confirm('Write a new letter? It replaces the one you have now.')) return
    setNote('')
    setWriting(true)
    await onWrite()
    setWriting(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied')
    } catch {
      setNote('Could not copy. Select the text and press Ctrl + C.')
    }
  }

  if (!letter) {
    return (
      <div className="letter">
        <p>The AI writes a letter for this job from your resume. You can edit it after that.</p>
        <button className="button" onClick={write} disabled={busy}>
          {writing ? 'Writing the letter…' : 'Write cover letter'}
        </button>
      </div>
    )
  }
  return (
    <div className="letter">
      <p>Written by AI. Check that every fact is true before you send it.</p>
      <textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setNote('')
        }}
        aria-label="Cover letter"
        maxLength={5000}
        disabled={writing}
      />
      <div className="job-actions">
        <button className="button" onClick={copy}>
          Copy
        </button>
        <button className="button quiet" onClick={() => onSave(text)} disabled={busy || text === letter || !text.trim()}>
          {text === letter ? 'Saved' : 'Save changes'}
        </button>
        <button className="button quiet" onClick={write} disabled={busy}>
          {writing ? 'Writing the letter…' : 'Write again'}
        </button>
        <span role="status">{note}</span>
      </div>
    </div>
  )
}
