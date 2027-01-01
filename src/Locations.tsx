import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import * as api from './api'
import { Icon } from './Icon'
import { checkLocation, MAX_LOCATIONS } from './validate'

// The places the agent searches, in this order. Each user has their own list, saved in the backend.
export function Locations() {
  const [places, setPlaces] = useState<string[]>([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.readLocations().then(setPlaces, (e: Error) => setError(e.message))
  }, [])

  async function save(next: string[]) {
    setSaving(true)
    setError('')
    try {
      setPlaces(await api.saveLocations(next))
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setSaving(false)
    }
  }

  async function add(event: FormEvent) {
    event.preventDefault()
    const problem = checkLocation(text, places)
    if (problem) return setError(problem)
    // "India" covers every city, so a new city goes before it when India is last.
    const end = places[places.length - 1]?.toLowerCase() === 'india' ? places.length - 1 : places.length
    if (await save([...places.slice(0, end), text.trim(), ...places.slice(end)])) setText('')
  }

  function moveUp(index: number) {
    const next = [...places]
    next.splice(index - 1, 0, ...next.splice(index, 1))
    save(next)
  }

  return (
    <section className="locations">
      <h2>Locations</h2>
      <p className="side-note">Searched from top to bottom.</p>
      <ol>
        {places.map((place, index) => (
          <li key={place}>
            <span title={place}>{place}</span>
            {index > 0 && (
              <button onClick={() => moveUp(index)} disabled={saving} aria-label={`Move ${place} up`}>
                <Icon name="up" />
              </button>
            )}
            {places.length > 1 && (
              <button
                onClick={() => save(places.filter((other) => other !== place))}
                disabled={saving}
                aria-label={`Remove ${place}`}
              >
                <Icon name="close" />
              </button>
            )}
          </li>
        ))}
      </ol>
      {places.length > 0 && places.length < MAX_LOCATIONS && (
        <form onSubmit={add}>
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Add a city or state"
            aria-label="Add a city or state"
            maxLength={40}
          />
          <button disabled={saving || !text.trim()} aria-label="Add location">
            <Icon name="plus" />
          </button>
        </form>
      )}
      {error && <p className="side-error" role="alert">{error}</p>}
    </section>
  )
}
