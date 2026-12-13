import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Check, LoaderCircle } from 'lucide-react'
import { Field } from './Field'
import { GoogleMark } from './GoogleMark'
import { AuthFailure, continueWithGoogle, logIn, resendConfirmation, signUp } from '../../auth/actions'

export type AuthMode = 'signup' | 'login'

type Values = { fullName: string; email: string; password: string; confirm: string }
type FieldName = keyof Values

const FIELDS: Record<AuthMode, FieldName[]> = {
  signup: ['fullName', 'email', 'password', 'confirm'],
  login: ['email', 'password'],
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function validate(mode: AuthMode, v: Values): Partial<Record<FieldName, string>> {
  const e: Partial<Record<FieldName, string>> = {}
  if (mode === 'signup') {
    if (!v.fullName.trim()) e.fullName = 'Enter your full name.'
    else if (v.fullName.trim().length > 120) e.fullName = 'Keep your name under 120 characters.'
  }
  if (!v.email.trim()) e.email = 'Enter your email address.'
  else if (!EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address, like name@school.edu.'
  if (!v.password) e.password = mode === 'signup' ? 'Choose a password.' : 'Enter your password.'
  else if (mode === 'signup' && v.password.length < 8) e.password = 'Use at least 8 characters.'
  if (mode === 'signup') {
    if (!v.confirm) e.confirm = 'Re-enter your password.'
    else if (v.confirm !== v.password) e.confirm = 'Passwords don’t match.'
  }
  return e
}

const LABEL: Record<FieldName, string> = {
  fullName: 'Full Name',
  email: 'Email Address',
  password: 'Password',
  confirm: 'Confirm Password',
}

/** Rows that fold away when switching to log in; hidden rows are inert so focus skips them. */
function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className="fold" data-open={open} inert={!open}>
      <div className="fold-inner">{children}</div>
    </div>
  )
}

interface Props {
  mode: AuthMode
  onModeChange: (mode: AuthMode) => void
  configured: boolean
  /** 0 → 1 share of this form that is validly filled */
  onProgress: (value: number) => void
  /** Called once Supabase has issued a session */
  onAuthenticated: () => void
  /** Lets the page know a submit is in flight, so a new session isn't mistaken for a returning visitor */
  onBusyChange: (busy: boolean) => void
}

export function AuthPanel({ mode, onModeChange, configured, onProgress, onAuthenticated, onBusyChange }: Props) {
  const [values, setValues] = useState<Values>({ fullName: '', email: '', password: '', confirm: '' })
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState<null | 'email' | 'google'>(null)
  const [done, setDone] = useState(false)
  const [failure, setFailure] = useState<AuthFailure | null>(null)
  const [confirmFor, setConfirmFor] = useState<string | null>(null)
  const [resent, setResent] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const summaryRef = useRef<HTMLDivElement>(null)
  const failureRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  const errors = useMemo(() => validate(mode, values), [mode, values])
  const fields = FIELDS[mode]
  const shown = (name: FieldName) => (touched[name] || submitted ? errors[name] : undefined)

  useEffect(() => {
    const valid = fields.filter((f) => !errors[f]).length
    onProgress(confirmFor || done ? 1 : valid / fields.length)
  }, [errors, fields, onProgress, confirmFor, done])

  useEffect(() => onBusyChange(busy !== null || done), [busy, done, onBusyChange])

  // A failed attempt moves focus to its explanation so it is read out and easy to act on.
  useEffect(() => {
    if (failure) failureRef.current?.focus()
  }, [failure])

  // Switching between states keeps what was typed but starts feedback fresh.
  useEffect(() => {
    setTouched({})
    setSubmitted(false)
    setFailure(null)
  }, [mode])

  const set = (name: FieldName) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [name]: e.target.value }))
    if (failure) setFailure(null)
  }
  const blur = (name: FieldName) => () => setTouched((t) => ({ ...t, [name]: true }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setSubmitted(true)
    setFailure(null)
    if (fields.some((f) => errors[f])) {
      requestAnimationFrame(() => summaryRef.current?.focus())
      return
    }
    setBusy('email')
    try {
      if (mode === 'signup') {
        const outcome = await signUp(values.fullName.trim(), values.email.trim(), values.password)
        if (outcome === 'confirm') {
          setConfirmFor(values.email.trim())
          setBusy(null)
          return
        }
      } else {
        await logIn(values.email.trim(), values.password)
      }
      setDone(true)
      setBusy(null)
      onAuthenticated()
    } catch (err) {
      setBusy(null)
      setFailure(err instanceof AuthFailure ? err : new AuthFailure('unknown', 'Something went wrong. Try again.'))
    }
  }

  const google = async () => {
    if (busy) return
    setFailure(null)
    setBusy('google')
    try {
      await continueWithGoogle()
      // The browser is now leaving for Google; keep the loading state until it does.
    } catch (err) {
      setBusy(null)
      setFailure(err instanceof AuthFailure ? err : new AuthFailure('unknown', 'Couldn’t open Google. Try again.'))
    }
  }

  const resend = async () => {
    if (!confirmFor) return
    setResent('sending')
    try {
      await resendConfirmation(confirmFor)
      setResent('sent')
    } catch {
      setResent('error')
    }
  }

  // ---------- Email confirmation step ----------
  if (confirmFor) {
    return (
      <section className="auth" aria-labelledby={titleId} data-state="confirm">
        <h2 id={titleId} className="auth-title" tabIndex={-1} ref={(el) => el?.focus()}>
          Check your inbox
        </h2>
        <p className="auth-lede">
          We sent a confirmation link to <strong className="font-medium text-paper">{confirmFor}</strong>. Open it to finish
          creating your Folio. You’ll land straight in your dashboard.
        </p>
        <div className="auth-actions">
          <button type="button" className="btn-quiet" onClick={resend} disabled={resent === 'sending'}>
            {resent === 'sending' ? 'Sending…' : 'Resend link'}
          </button>
          <button
            type="button"
            className="auth-link"
            onClick={() => {
              setConfirmFor(null)
              setResent('idle')
            }}
          >
            Use a different email
          </button>
        </div>
        <p className="auth-status" role="status" aria-live="polite">
          {resent === 'sent' ? 'A new link is on its way.' : resent === 'error' ? 'Couldn’t resend just now. Try again in a minute.' : ''}
        </p>
      </section>
    )
  }

  const failing = submitted ? fields.filter((f) => errors[f]) : []
  const primary = mode === 'signup' ? 'Create Account' : 'Log In'

  return (
    <section className="auth" aria-labelledby={titleId} data-mode={mode} aria-busy={busy !== null}>
      <h2 id={titleId} className="auth-title" key={mode}>
        {mode === 'signup' ? 'Create your account' : 'Log in to your Folio'}
      </h2>

      {!configured && (
        <p className="auth-notice" role="note">
          Prototype build: log in with the demo account <strong className="font-medium text-mist">medansh@folio.demo</strong> /{' '}
          <strong className="font-medium text-mist">Folio123!</strong> to explore. New accounts open once Folio’s backend is
          connected.
        </p>
      )}

      <button type="button" className="btn-google" onClick={google} disabled={busy !== null || done}>
        {busy === 'google' ? <LoaderCircle className="spin" aria-hidden="true" strokeWidth={1.75} /> : <GoogleMark />}
        <span>{busy === 'google' ? 'Opening Google…' : 'Continue with Google'}</span>
      </button>

      <div className="auth-or" role="separator" aria-label="or">
        <span aria-hidden="true">OR</span>
      </div>

      <form className="auth-form" noValidate onSubmit={submit}>
        {failing.length > 0 && (
          <div ref={summaryRef} className="auth-summary" role="alert" tabIndex={-1} aria-labelledby={`${titleId}-sum`}>
            <p id={`${titleId}-sum`}>{failing.length === 1 ? 'One thing needs fixing:' : `${failing.length} things need fixing:`}</p>
            <ul>
              {failing.map((f) => (
                <li key={f}>
                  <a
                    href={`#${f}`}
                    onClick={(e) => {
                      e.preventDefault()
                      document.querySelector<HTMLInputElement>(`.auth-form input[name="${f}"]`)?.focus()
                    }}
                  >
                    {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Fold open={mode === 'signup'}>
          <Field
            name="fullName"
            label={LABEL.fullName}
            autoComplete="name"
            value={values.fullName}
            onChange={set('fullName')}
            onBlur={blur('fullName')}
            error={shown('fullName')}
            required={mode === 'signup'}
          />
        </Fold>
        <Field
          name="email"
          label={LABEL.email}
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          autoCapitalize="none"
          value={values.email}
          onChange={set('email')}
          onBlur={blur('email')}
          error={shown('email')}
          required
        />
        <Field
          name="password"
          label={LABEL.password}
          type="password"
          revealable
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
          value={values.password}
          onChange={set('password')}
          onBlur={blur('password')}
          error={shown('password')}
          hint={mode === 'signup' ? 'At least 8 characters.' : undefined}
          required
        />
        <Fold open={mode === 'signup'}>
          <Field
            name="confirm"
            label={LABEL.confirm}
            type="password"
            revealable
            autoComplete="new-password"
            value={values.confirm}
            onChange={set('confirm')}
            onBlur={blur('confirm')}
            error={shown('confirm')}
            required={mode === 'signup'}
          />
        </Fold>

        {failure && (
          <div ref={failureRef} className="auth-failure" role="alert" tabIndex={-1}>
            <p>{failure.message}</p>
            {failure.code === 'exists' && mode === 'signup' && (
              <button type="button" className="auth-link" onClick={() => onModeChange('login')}>
                Log in instead
              </button>
            )}
            {failure.code === 'credentials' && mode === 'login' && (
              <button type="button" className="auth-link" onClick={() => onModeChange('signup')}>
                Create an account instead
              </button>
            )}
          </div>
        )}

        <button type="submit" className="btn-primary" data-state={done ? 'done' : busy === 'email' ? 'busy' : 'idle'} disabled={busy !== null || done}>
          {done ? (
            <>
              <Check aria-hidden="true" strokeWidth={2} />
              <span>{mode === 'signup' ? 'Account created' : 'Logged in'}</span>
            </>
          ) : busy === 'email' ? (
            <>
              <LoaderCircle className="spin" aria-hidden="true" strokeWidth={1.75} />
              <span>{mode === 'signup' ? 'Creating your account…' : 'Logging you in…'}</span>
            </>
          ) : (
            <>
              <span>{primary}</span>
              <ArrowRight aria-hidden="true" strokeWidth={1.75} />
            </>
          )}
        </button>
        <p className="sr-only" role="status" aria-live="polite">
          {done ? 'Signed in. Opening your dashboard.' : ''}
        </p>
      </form>

      <p className="auth-switch">
        {mode === 'signup' ? 'Already have an account?' : 'New to Folio?'}{' '}
        <button type="button" className="auth-link" onClick={() => onModeChange(mode === 'signup' ? 'login' : 'signup')} disabled={busy !== null || done}>
          {mode === 'signup' ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </section>
  )
}
