import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { ROUTES } from '../routes'
import '../styles/app.css'

/** Quiet holding state while the session is being restored. */
function Pending() {
  return (
    <div className="grid min-h-svh place-items-center bg-ink" role="status" aria-live="polite">
      <span className="sr-only">Loading your account</span>
      <span className="auth-pending" aria-hidden="true" />
    </div>
  )
}

/** Only signed-in users may enter; everyone else is sent to the Credentials Page. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Pending />
  if (status === 'unauthenticated') return <Navigate to={ROUTES.credentials} replace state={{ from: location.pathname }} />
  return <>{children}</>
}
