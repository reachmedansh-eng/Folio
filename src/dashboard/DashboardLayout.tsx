import { useEffect, useState } from 'react'
import { Outlet, useLocation, useMatch } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { PROTOTYPE_ACCOUNT } from '../prototype/account'
import { WorkspaceProvider, loadWorkspace, useWorkspace, type Workspace } from './store'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import './dashboard.css'

const TITLES: Record<string, string> = {
  '/dashboard': 'Home',
  '/dashboard/templates': 'Templates',
  '/dashboard/profile': 'Profile',
  '/dashboard/settings': 'Settings',
  '/dashboard/share': 'Share',
  '/dashboard/examples': 'Examples',
  '/dashboard/resources': 'Tips & Resources',
}

function Shell() {
  const { theme, toast } = useWorkspace()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const templatePreview = useMatch('/dashboard/templates/:templateId/preview')
  // My Folio (the website) and the Website Editor take the whole screen, like template previews.
  const example = useMatch('/dashboard/examples/:exampleId')
  const fullscreen = Boolean(templatePreview) || Boolean(example) || pathname === '/dashboard/folio' || pathname.startsWith('/dashboard/edit')

  useEffect(() => {
    setMenuOpen(false)
    if (fullscreen) return // full-screen pages name themselves
    const key = Object.keys(TITLES).filter((k) => pathname.startsWith(k)).sort((a, b) => b.length - a.length)[0]
    document.title = `${TITLES[key] ?? 'Dashboard'} — Folio`
  }, [pathname, fullscreen])

  useEffect(() => {
    document.documentElement.style.colorScheme = theme
    return () => {
      document.documentElement.style.colorScheme = ''
    }
  }, [theme])

  // Full-screen pages keep the workspace and drop the dashboard chrome.
  if (fullscreen)
    return (
      <div className="dash" data-theme={theme} data-fullscreen data-dash-root>
        <Outlet />
        <div className="toast-region" role="status" aria-live="polite">
          {toast && <div className="toast">{toast}</div>}
        </div>
      </div>
    )

  return (
    <div className="dash" data-theme={theme} data-dash-root>
      <a href="#dash-main" className="skip-link">
        Skip to content
      </a>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="dash-main">
        <TopBar onMenu={() => setMenuOpen(true)} />
        <main id="dash-main" className="dash-content" key={pathname} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  )
}

/** Reads the student's Folio from their account before the workspace opens. */
function AccountWorkspace({ userId, name, email }: { userId: string; name: string; email: string }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setFailed(false)
    loadWorkspace(userId, name, email).then(
      (ws) => active && setWorkspace(ws),
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
    // Name and email only seed a brand-new account; a refreshed session must not reload the Folio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, attempt])

  if (!workspace)
    return (
      <div className="grid min-h-svh place-items-center bg-ink text-paper" role="status" aria-live="polite">
        {failed ? (
          <div className="grid justify-items-center gap-5 px-6 text-center">
            <p>Your Folio could not be loaded. Check your connection and try again.</p>
            <button type="button" className="btn btn-quiet" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <span className="sr-only">Loading your Folio</span>
            <span className="auth-pending" aria-hidden="true" />
          </>
        )}
      </div>
    )
  return (
    <WorkspaceProvider name={name} email={email} userId={userId} initial={workspace}>
      <Shell />
    </WorkspaceProvider>
  )
}

/** The signed-in workspace. Identity comes from the auth layer; the Folio comes from the account when there is one. */
export default function DashboardLayout() {
  const { prototype, user } = useAuth()
  const name = prototype?.name ?? (user?.user_metadata?.full_name as string | undefined) ?? PROTOTYPE_ACCOUNT.name
  const email = prototype?.email ?? user?.email ?? PROTOTYPE_ACCOUNT.email
  if (user) return <AccountWorkspace key={user.id} userId={user.id} name={name} email={email} />
  return (
    <WorkspaceProvider name={name} email={email}>
      <Shell />
    </WorkspaceProvider>
  )
}
