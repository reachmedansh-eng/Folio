import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ImageIcon } from 'lucide-react'
import { EDIT, editCategory, ROUTES } from '../../routes'
import { MAX_ENTRIES } from '../../folio/model'
import { CATEGORIES, type Category } from '../data/categories'
import { useWorkspace } from '../store'
import { HeroPuzzle } from './HeroPuzzle'
import { PieceSlot } from './primitives'

export function Hero() {
  const { workspace } = useWorkspace()
  const first = workspace.profile.fullName.trim().split(/\s+/)[0] || 'there'
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-text">
        <p className="hero-kicker">Welcome to Folio,</p>
        <h1 id="hero-title" className="hero-name">
          {first}.
        </h1>
        <p className="hero-sub">Let’s start building your story.</p>
      </div>
      <div className="hero-visual">
        <HeroPuzzle />
      </div>
      <p className="hero-tagline">
        <span>Every piece, builds your story.</span>
        <span className="hero-tagline-rule" aria-hidden="true" />
      </p>
    </section>
  )
}

export function StoryCategoryCard({ category }: { category: Category }) {
  const { count } = useWorkspace()
  const total = count(category.id)
  const ratio = total / MAX_ENTRIES
  return (
    <Link to={editCategory(category.id)} className="story-card" aria-label={`${category.name}: ${total} of ${MAX_ENTRIES} entries. Open in the editor`}>
      <PieceSlot category={category} filled={total > 0} />
      <span className="story-card-name">{category.name}</span>
      <span className="story-card-count">
        {total}/{MAX_ENTRIES}
      </span>
      <span className="story-card-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${ratio})` }} />
      </span>
    </Link>
  )
}

export function YourStory() {
  const navigate = useNavigate()
  return (
    <section className="panel your-story" aria-labelledby="your-story-title">
      <div className="panel-head">
        <div>
          <div className="panel-title-row">
            <h2 id="your-story-title" className="panel-title">
              Your Story
            </h2>
            <Link to={ROUTES.folio} className="circle-btn" aria-label="Open My Folio">
              <ArrowRight aria-hidden="true" strokeWidth={1.5} />
            </Link>
          </div>
          <p className="panel-sub">Fill in each piece to bring your story to life.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate(EDIT.content)}>
          Start Building <ArrowRight aria-hidden="true" strokeWidth={1.75} />
        </button>
      </div>
      <div className="story-grid">
        {CATEGORIES.map((c) => (
          <StoryCategoryCard key={c.id} category={c} />
        ))}
      </div>
    </section>
  )
}

export function PreviewPanel() {
  const { totalPieces } = useWorkspace()
  return (
    <section className="panel preview-panel" aria-labelledby="preview-title">
      <div className="panel-title-row">
        <h2 id="preview-title" className="panel-title panel-title-sm">
          <Link to={ROUTES.folio} className="panel-link">
            Preview Your Folio
          </Link>
        </h2>
        <Link to={ROUTES.folio} className="circle-btn" aria-label="Open My Folio" tabIndex={-1}>
          <ArrowRight aria-hidden="true" strokeWidth={1.5} />
        </Link>
      </div>
      <p className="panel-sub">See how your story looks.</p>
      <Link to={ROUTES.folio} className="preview-frame" aria-label="Open My Folio, your website">
        {/* Replaceable: a rendered thumbnail of the Folio goes here once it has content */}
        <span className="preview-windows" aria-hidden="true">
          <span className="preview-window back">
            <span className="dots" />
          </span>
          <span className="preview-window front">
            <span className="dots" />
            <ImageIcon strokeWidth={1.25} />
          </span>
        </span>
        <span className="preview-caption">
          {totalPieces ? `${totalPieces} ${totalPieces > 1 ? 'entries' : 'entry'} added. Open My Folio to see your website.` : 'Add a few pieces to see your Folio preview here.'}
        </span>
      </Link>
    </section>
  )
}
