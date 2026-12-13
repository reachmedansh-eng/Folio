/**
 * PROTOTYPE ONLY — remove when Supabase is connected.
 *
 * A single demo account so the Dashboard can be explored before the backend exists.
 * It is used only when no Supabase project is configured, lives in sessionStorage for the
 * current tab session, and is never sent anywhere. These are not production credentials.
 */
export const PROTOTYPE_ACCOUNT = {
  name: 'Medansh Gupta',
  email: 'medansh@folio.demo',
  password: 'Folio123!',
} as const

const KEY = 'folio:prototype-session'
type Listener = () => void
const listeners = new Set<Listener>()

export interface PrototypeSession {
  name: string
  email: string
}

export function readPrototypeSession(): PrototypeSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as PrototypeSession) : null
  } catch {
    return null
  }
}

export function startPrototypeSession(email: string, password: string): boolean {
  const ok = email.trim().toLowerCase() === PROTOTYPE_ACCOUNT.email && password === PROTOTYPE_ACCOUNT.password
  if (!ok) return false
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ name: PROTOTYPE_ACCOUNT.name, email: PROTOTYPE_ACCOUNT.email }))
  } catch {
    /* storage unavailable: the session simply won't survive a refresh */
  }
  listeners.forEach((l) => l())
  return true
}

export function endPrototypeSession() {
  try {
    sessionStorage.removeItem(KEY)
    sessionStorage.removeItem('folio:prototype-workspace')
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l())
}

export function onPrototypeSessionChange(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
