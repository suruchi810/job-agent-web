import { useEffect, useRef, useState } from 'react'

// TypeScript has no types for the browser's speech recognition yet, so these are the parts we use.
type SpeechResults = ArrayLike<ArrayLike<{ transcript: string }>>
interface Recognition {
  lang: string
  interimResults: boolean
  onresult: ((event: { results: SpeechResults }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionClass = new () => Recognition

const browser = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass }
const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition

// Indian English writes Hindi words in English letters, so a Hinglish question also gets a Hinglish answer.
const LANGUAGE = 'en-IN'

const ERRORS: Record<string, string> = {
  'not-allowed': 'The microphone is blocked. Allow it in your browser settings and try again.',
  'audio-capture': 'No microphone was found.',
  'no-speech': 'I could not hear anything. Please try again.',
  network: 'Voice typing needs an internet connection. Please try again.',
}

/** Voice typing. onText gets everything heard since start(), again and again while the user speaks. */
export function useVoiceInput(onText: (spoken: string) => void) {
  const current = useRef<Recognition | null>(null)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')

  /** Stop at once and ignore anything not yet written. */
  function cancel() {
    const recognition = current.current
    current.current = null
    recognition?.abort()
    setListening(false)
    setError('')
  }

  function start() {
    if (!SpeechRecognition) return
    cancel()
    const recognition = new SpeechRecognition()
    current.current = recognition
    recognition.lang = LANGUAGE
    recognition.interimResults = true
    // The browser can still send events after cancel(), so each one checks that this recording is the current one.
    recognition.onresult = (event) => {
      if (current.current !== recognition) return
      onText(Array.from(event.results, (result) => result[0].transcript).join(''))
    }
    recognition.onerror = (event) => {
      if (current.current !== recognition || event.error === 'aborted') return
      setError(ERRORS[event.error] ?? 'Voice typing did not work. Please try again.')
    }
    recognition.onend = () => {
      if (current.current !== recognition) return
      current.current = null
      setListening(false)
    }
    try {
      recognition.start()
      setListening(true)
    } catch {
      current.current = null
      setError('Voice typing did not work. Please try again.')
    }
  }

  /** Stop listening, but keep the last words. */
  function stop() {
    current.current?.stop()
  }

  // Turn the microphone off when the page closes, for example on logout.
  useEffect(() => () => {
    const recognition = current.current
    current.current = null
    recognition?.abort()
  }, [])

  return { supported: SpeechRecognition !== undefined, listening, error, start, stop, cancel }
}
