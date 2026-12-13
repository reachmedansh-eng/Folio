import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { onPrototypeSessionChange, readPrototypeSession, type PrototypeSession } from '../prototype/account'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

interface AuthState {
  status: AuthStatus
  session: Session | null
  user: User | null
  /** False until Supabase keys are provided. */
  configured: boolean
  /** Set when signed in with the prototype demo account (only possible without Supabase). */
  prototype: PrototypeSession | null
}

const AuthContext = createContext<AuthState | null>(null)

/** Keeps the app in sync with the Supabase session across refreshes, tabs and route changes. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<AuthStatus>(isSupabaseConfigured ? 'loading' : 'unauthenticated')
  const [prototype, setPrototype] = useState<PrototypeSession | null>(() => (isSupabaseConfigured ? null : readPrototypeSession()))

  useEffect(() => {
    if (!supabase) return
    let active = true

    // Resolves after any OAuth / email-link code in the URL has been exchanged.
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setStatus(data.session ? 'authenticated' : 'unauthenticated')
    })

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return
      setSession(next)
      setStatus(next ? 'authenticated' : 'unauthenticated')
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  // Prototype-only: follows the demo session when no backend is configured.
  useEffect(() => {
    if (isSupabaseConfigured) return
    return onPrototypeSessionChange(() => setPrototype(readPrototypeSession()))
  }, [])

  const value = useMemo<AuthState>(() => {
    const effective: AuthStatus = !isSupabaseConfigured ? (prototype ? 'authenticated' : 'unauthenticated') : status
    return { status: effective, session, user: session?.user ?? null, configured: isSupabaseConfigured, prototype }
  }, [status, session, prototype])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
