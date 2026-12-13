import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, LayoutGrid, Link2, Lock, PencilLine, Plus, Share2, Upload, Users } from 'lucide-react'
import { EDIT, ROUTES } from '../../routes'
import { useWorkspace } from '../store'
import { Hero, PreviewPanel, YourStory } from '../components/home'
import { ActionCard, EmptyState, PageHeader } from '../components/primitives'

/* ================================ Home ================================ */
export function HomeView() {
  const navigate = useNavigate()
  return (
    <div className="home">
      <Hero />
      <div className="story-row">
        <YourStory />
        <PreviewPanel />
      </div>

      <section aria-labelledby="quick-actions" className="card-section">
        <h2 id="quick-actions" className="section-title">
          Quick Actions
        </h2>
        <div className="card-row">
          <ActionCard icon={Plus} title="Add Your First Piece" description="Start with any section of your Folio." onClick={() => navigate(EDIT.content)} />
          <ActionCard icon={PencilLine} title="Edit My Folio" description="Open the editor to add content and shape your website." onClick={() => navigate(ROUTES.edit)} />
          <ActionCard icon={Share2} title="Share Your Folio" description="Get your unique link and share it." onClick={() => navigate(ROUTES.share)} />
        </div>
      </section>

      <section aria-labelledby="explore-grow" className="card-section">
        <h2 id="explore-grow" className="section-title">
          Explore &amp; Grow
        </h2>
        <div className="card-row">
          <ActionCard icon={LayoutGrid} title="Templates" description="Get started with a template or customise your own." onClick={() => navigate(ROUTES.templates)} />
          <ActionCard icon={Users} title="Explore Examples" description="Five complete Folios, one for each template." onClick={() => navigate(ROUTES.examples)} />
          <ActionCard icon={BookOpen} title="Tips & Resources" description="Improve your Folio with helpful guides." onClick={() => navigate(ROUTES.resources)} />
        </div>
      </section>
    </div>
  )
}

export function BackLink({ to = ROUTES.dashboard, label = 'Back to Home' }: { to?: string; label?: string }) {
  return (
    <Link to={to} className="back-link">
      <ArrowLeft aria-hidden="true" strokeWidth={1.5} /> {label}
    </Link>
  )
}

/* ================================ Share ================================ */
export function ShareView() {
  const { totalPieces } = useWorkspace()
  const navigate = useNavigate()
  const ready = totalPieces > 0
  return (
    <div className="view">
      <PageHeader back={<BackLink />} title="Share Your Folio" description="Publish your Folio and share one link to your whole story." />
      <section className="panel share-panel" aria-labelledby="share-status">
        {ready ? (
          <>
            <h2 id="share-status" className="panel-title panel-title-sm">
              Ready to publish
            </h2>
            <p className="panel-sub">
              {totalPieces} {totalPieces > 1 ? 'entries' : 'entry'} on your Folio so far.
            </p>
            <div className="share-url" aria-label="Public link">
              <Link2 aria-hidden="true" strokeWidth={1.5} />
              <span>Your public link will appear here after publishing.</span>
            </div>
            <div className="notice">
              <Lock aria-hidden="true" strokeWidth={1.5} />
              <p>Publishing isn’t available in this prototype yet. It switches on when Folio’s backend is connected, and your link is created then.</p>
            </div>
            <button type="button" className="btn btn-primary" disabled>
              Publish Folio
            </button>
          </>
        ) : (
          <EmptyState
            icon={Share2}
            title="Nothing to share yet"
            action={
              <button type="button" className="btn btn-primary" onClick={() => navigate(EDIT.content)}>
                Add your first piece <ArrowRight aria-hidden="true" strokeWidth={1.75} />
              </button>
            }
          >
            Add at least one piece to your Folio before it can be published and shared.
          </EmptyState>
        )}
      </section>
      <p className="fine-print">
        <Upload aria-hidden="true" strokeWidth={1.5} /> When publishing arrives, you’ll choose exactly which pieces are public.
      </p>
    </div>
  )
}

