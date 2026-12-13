import { appPath } from '../lib/appPath'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useAuth } from '../auth/AuthProvider'
import { ROUTES } from '../routes'
import { RuledPage } from '../components/credentials/RuledPage'
import { AuthPanel, type AuthMode } from '../components/credentials/AuthPanel'
import '../styles/credentials.css'

gsap.registerPlugin(useGSAP)

/**
 * Credentials Page — an open folio spread.
 * Left page: Folio’s message on ruled paper that fills with writing as the account takes shape.
 * The fold between the pages is the only structural line; the right page holds the form.
 */
export default function CredentialsPage() {
  const root = useRef<HTMLDivElement>(null)
  const signature = useRef<HTMLDivElement>(null)
  const message = useRef<HTMLDivElement>(null)
  const keepClear = useMemo(() => [signature, message], [])

  const navigate = useNavigate()
  const { status, configured } = useAuth()
  const [params, setParams] = useSearchParams()
  const mode: AuthMode = params.get('mode') === 'login' ? 'login' : 'signup'

  const [progress, setProgress] = useState(0)
  const [complete, setComplete] = useState(false)
  const inFlight = useRef(false)
  const leaving = useRef(false)

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Someone who is already signed in goes straight to their dashboard.
  useEffect(() => {
    if (status === 'authenticated' && !inFlight.current && !leaving.current) navigate(ROUTES.dashboard, { replace: true })
  }, [status, navigate])

  useEffect(() => {
    document.title = mode === 'signup' ? 'Create your Folio — Folio' : 'Log in — Folio'
  }, [mode])

  const setMode = useCallback(
    (next: AuthMode) => setParams(next === 'login' ? { mode: 'login' } : {}, { replace: true }),
    [setParams],
  )

  // Entrance: the fold draws, then each page settles in. Quiet by design.
  useGSAP(
    () => {
      if (reduced()) return
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-fold]', { scaleY: 0, duration: 1.1, ease: 'power3.inOut' }, 0)
        .from('.ruled-page', { autoAlpha: 0, duration: 1.4 }, 0.2)
        .from('[data-rise]', { autoAlpha: 0, y: 22, duration: 0.9, stagger: 0.08 }, 0.35)
        .from('.auth > *', { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.05, clearProps: 'transform,opacity,visibility' }, 0.55)
    },
    { scope: root },
  )

  // Success: every line of the page is written, then the spread gives way to the dashboard.
  const onAuthenticated = useCallback(() => {
    leaving.current = true
    setComplete(true)
    const go = () => navigate(ROUTES.dashboard, { replace: true })
    if (reduced()) return go()
    gsap
      .timeline({ delay: 0.9, onComplete: go })
      .to(root.current, { autoAlpha: 0, duration: 0.6, ease: 'power2.inOut' })
  }, [navigate])

  const onBusyChange = useCallback((busy: boolean) => {
    inFlight.current = busy
  }, [])

  return (
    <div ref={root} className="spread">
      <main className="spread-grid">
        {/* Left page */}
        <div className="page page-left">
          <RuledPage progress={progress} complete={complete} keepClear={keepClear} />

          <div ref={signature} className="signature">
            <Link to={ROUTES.onboarding} className="signature-mark" aria-label="Folio, back to the introduction" data-rise>
              <img src={appPath(appPath('/brand/wordmark.png'))} alt="Folio" width={187} height={79} />
            </Link>
            <p className="signature-tagline" data-rise>
              Every piece, builds your story.
            </p>
          </div>

          <div ref={message} className="message">
            <h1 className="message-title" data-rise>
              Create your Folio.
            </h1>
            <p className="message-copy" data-rise>
              Create an account and start building your own story.
            </p>
          </div>
        </div>

        {/* The fold */}
        <span className="fold-line" data-fold aria-hidden="true" />

        {/* Right page */}
        <div className="page page-right">
          <AuthPanel
            mode={mode}
            onModeChange={setMode}
            configured={configured}
            onProgress={setProgress}
            onAuthenticated={onAuthenticated}
            onBusyChange={onBusyChange}
          />
        </div>
      </main>
    </div>
  )
}
