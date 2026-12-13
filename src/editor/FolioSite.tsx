import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Pencil } from 'lucide-react'
import { EDIT, ROUTES } from '../routes'
import { useWorkspace } from '../dashboard/store'
import { activeTemplate, folioFromDoc, styleFor, type FolioDoc } from '../folio/site'
import { TemplateRenderer, TemplateScaled, templateById } from '../templates/registry'
import './editor.css'

/**
 * The one website renderer. My Folio, the editor's Preview and the editor's live view all go
 * through `useSite`, so they can never show different versions of the same Folio.
 */
export function useSite(doc: FolioDoc) {
  const { workspace } = useWorkspace()
  const avatar = workspace.profile.avatar
  const portraitStyle = workspace.profile.portraitStyle ?? 'photo'
  return useMemo(() => {
    const templateId = activeTemplate(doc.site)
    const portrait = avatar ? { src: avatar, alt: doc.about.name } : null
    return { templateId, folio: folioFromDoc(doc, portrait, portraitStyle), look: styleFor(doc.site, templateId) }
  }, [doc, avatar, portraitStyle])
}

/** The actual website, full size, scrolling with the page exactly as a visitor sees it. */
export function FolioSite({ doc }: { doc: FolioDoc }) {
  const { templateId, folio, look } = useSite(doc)
  return (
    <div className="site-stage" key={templateId}>
      <TemplateRenderer templateId={templateId} folio={folio} mode="full" look={look} />
    </div>
  )
}

/** The same website, scaled to sit beside the editor's controls. */
export function FolioSiteLive({ doc, canvas, interactive }: { doc: FolioDoc; canvas: number; interactive?: boolean }) {
  const { templateId, folio, look } = useSite(doc)
  return <TemplateScaled key={`${templateId}-${canvas}`} templateId={templateId} folio={folio} look={look} canvas={canvas} interactive={interactive} />
}

/* =============================== My Folio =============================== */

/** My Folio: the student's saved website, outside the editor. */
export default function MyFolioPage() {
  const { saved, dirty, totalPieces } = useWorkspace()
  const template = templateById(activeTemplate(saved.site))!

  useEffect(() => {
    document.title = 'My Folio — Folio'
  }, [])

  return (
    <div className="site-page">
      <FolioSite doc={saved} />
      <div className="site-bar" role="toolbar" aria-label="My Folio">
        <Link to={ROUTES.dashboard} className="site-bar-btn">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          <span>Dashboard</span>
        </Link>
        <p className="site-bar-note">
          <strong>My Folio</strong>
          <span>{totalPieces === 0 ? 'Nothing added yet' : dirty ? 'Unsaved edits are not shown' : `${template.name} template`}</span>
        </p>
        <Link to={totalPieces === 0 ? EDIT.content : ROUTES.edit} className="site-bar-btn" data-primary>
          <Pencil aria-hidden="true" strokeWidth={1.5} />
          <span>Edit My Folio</span>
        </Link>
      </div>
    </div>
  )
}
