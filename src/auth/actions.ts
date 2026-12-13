import { appPath } from '../lib/appPath'
import type { AuthError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { ROUTES } from '../routes'
import { endPrototypeSession, startPrototypeSession } from '../prototype/account'

export type AuthFailureCode = 'exists' | 'credentials' | 'unconfirmed' | 'rate' | 'network' | 'weak' | 'unavailable' | 'unknown'

export class AuthFailure extends Error {
  constructor(
    public code: AuthFailureCode,
    message: string,
  ) {
    super(message)
  }
}

/** The same sentence whether the email is unknown or the password is wrong, so it never reveals which accounts exist. */
const INCORRECT = 'Incorrect email or password. Please try again.'

const NOT_CONFIGURED = new AuthFailure('unavailable', 'Sign-in isn’t connected in this build yet.')

/** Turns Supabase errors into plain, actionable sentences. */
function explain(error: AuthError | Error): AuthFailure {
  const text = error.message.toLowerCase()
  const code = 'code' in error ? String(error.code ?? '') : ''
  if (code === 'user_already_exists' || text.includes('already registered'))
    return new AuthFailure('exists', 'We couldn’t create an account with these details. If you already have one, log in instead.')
  if (code === 'invalid_credentials' || text.includes('invalid login credentials'))
    return new AuthFailure('credentials', INCORRECT)
  if (code === 'email_not_confirmed' || text.includes('not confirmed'))
    return new AuthFailure('unconfirmed', 'Confirm your email first. Open the link we sent to your inbox.')
  if (code === 'weak_password' || text.includes('password should'))
    return new AuthFailure('weak', 'Choose a stronger password: at least 8 characters.')
  if (code.includes('rate_limit') || text.includes('rate limit') || text.includes('too many'))
    return new AuthFailure('rate', 'Too many attempts. Wait a minute, then try again.')
  if (text.includes('fetch') || text.includes('network'))
    return new AuthFailure('network', 'Couldn’t reach Folio. Check your connection and try again.')
  return new AuthFailure('unknown', error.message)
}

const dashboardUrl = () => `${window.location.origin}${appPath(ROUTES.dashboard)}`

/**
 * Creates an account. Resolves to `confirm` when the project requires email confirmation
 * (no session yet), or `signed-in` when a session was issued immediately.
 */
export async function signUp(fullName: string, email: string, password: string): Promise<'confirm' | 'signed-in'> {
  if (!supabase) throw NOT_CONFIGURED
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: dashboardUrl() },
  })
  if (error) throw explain(error)
  // Supabase returns a user with no identities when the email is already taken. That case is
  // answered exactly like a new sign-up ("check your inbox"), so the form never confirms that
  // an address has an account.
  if (data.user && data.user.identities?.length === 0) return 'confirm'
  return data.session ? 'signed-in' : 'confirm'
}

export async function logIn(email: string, password: string) {
  if (!supabase) {
    // PROTOTYPE ONLY: without a backend, the demo account opens a local prototype session.
    if (startPrototypeSession(email, password)) return
    throw new AuthFailure('credentials', INCORRECT)
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw explain(error)
}

/** Leaves the page for Google; Supabase returns the user to the Dashboard route with a session. */
export async function continueWithGoogle() {
  if (!supabase) throw NOT_CONFIGURED
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: dashboardUrl() },
  })
  if (error) {
    if (error.message.toLowerCase().includes('provider is not enabled'))
      throw new AuthFailure('unavailable', 'Google sign-in isn’t enabled for this project yet. Use email for now.')
    throw explain(error)
  }
}

export async function resendConfirmation(email: string) {
  if (!supabase) throw NOT_CONFIGURED
  const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: dashboardUrl() } })
  if (error) throw explain(error)
}

export async function signOut() {
  if (!supabase) return endPrototypeSession()
  await supabase.auth.signOut()
}
