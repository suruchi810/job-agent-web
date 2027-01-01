import { useState } from 'react'
import type { ComponentProps, FormEvent } from 'react'
import * as api from './api'
import { ResumeScan } from './ResumeScan'
import { Icon } from './Icon'
import { checkEmail, checkName, checkNewEmail, checkNewPassword, checkRepeated } from './validate'

const EMPTY = { name: '', email: '', password: '', repeated: '' }
type FieldName = keyof typeof EMPTY

export function LoginPage({ onLogin }: { onLogin: (session: api.Session) => void }) {
  const [isNew, setIsNew] = useState(false)
  const [values, setValues] = useState(EMPTY)
  const [checked, setChecked] = useState<FieldName[]>([]) // fields whose error may be shown
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const errors: Partial<Record<FieldName, string>> = isNew
    ? {
        name: checkName(values.name),
        email: checkNewEmail(values.email),
        password: checkNewPassword(values.password),
        repeated: checkRepeated(values.repeated, values.password),
      }
    : { email: checkEmail(values.email), password: values.password ? '' : 'Enter your password.' }

  // What every field needs. An error appears after leaving a filled field, or after pressing the button.
  const field = (name: FieldName) => ({
    id: name,
    value: values[name],
    error: checked.includes(name) ? errors[name] : '',
    onChange: (event: { target: HTMLInputElement }) => setValues({ ...values, [name]: event.target.value }),
    onBlur: () => values[name] && setChecked([...checked, name]),
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const names = Object.keys(errors) as FieldName[]
    const firstWrong = names.find((name) => errors[name])
    if (firstWrong) {
      setChecked(names)
      document.getElementById(firstWrong)?.focus()
      return
    }
    setSending(true)
    try {
      const { name, email, password } = values
      onLogin(await (isNew ? api.signUp(name, email, password) : api.logIn(email, password)))
    } catch (e) {
      setError((e as Error).message)
      setSending(false)
    }
  }

  return (
    <div className="login-page">
      <section className="intro">
        <h1 className="brand">
          <Icon name="compass" />
          Job Agent
        </h1>
        <div className="intro-body">
          <p className="pitch">Apply where you fit</p>
          <p className="intro-text">An AI agent checks your resume against each job and shows what you still need to learn.</p>
          <ResumeScan />
        </div>
      </section>
      <main className="login">
        <h2>{isNew ? 'Create your account' : 'Log in'}</h2>
        <p>{isNew ? 'All fields are required.' : 'Your chats and saved jobs are only visible to you.'}</p>
        {/* noValidate: we show our own messages instead of the browser's popups */}
        <form onSubmit={submit} noValidate>
          {isNew && <Field label="Full name" autoComplete="name" maxLength={80} {...field('name')} />}
          <Field label="Email" type="email" autoComplete="email" maxLength={200} {...field('email')} />
          <Field
            label="Password"
            type="password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
            maxLength={128}
            help={
              isNew
                ? 'At least 8 characters, with a letter and a number. Use a password you don’t use anywhere else. It can’t be reset yet.'
                : undefined
            }
            {...field('password')}
          />
          {isNew && (
            <Field
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              maxLength={128}
              {...field('repeated')}
            />
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button" disabled={sending} onMouseDown={keepFocus}>
            {isNew ? 'Create account' : 'Log in'}
          </button>
        </form>
        <button
          className="link"
          onMouseDown={keepFocus}
          onClick={() => {
            setIsNew(!isNew)
            setValues({ ...values, password: '', repeated: '' })
            setChecked([])
            setError('')
          }}
        >
          {isNew ? 'I already have an account' : 'Create a new account'}
        </button>
      </main>
    </div>
  )
}

// Without this, a new error message could push the button away in the middle of a click.
const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault()

type FieldProps = ComponentProps<'input'> & { id: string; label: string; error?: string; help?: string }

function Field({ id, label, error, help, ...input }: FieldProps) {
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-required aria-invalid={Boolean(error)} aria-describedby={describedBy || undefined} {...input} />
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
      {help && <p id={`${id}-help`} className="note">{help}</p>}
    </div>
  )
}
