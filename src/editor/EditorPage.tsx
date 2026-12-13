import { useEffect, useRef, useState } from 'react'
import { NavLink, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Eye, Globe, LayoutPanelTop, Monitor, Palette, PenLine, Smartphone, type LucideIcon } from 'lucide-react'
import { EDIT, ROUTES } from '../routes'
import { useWorkspace } from '../dashboard/store'
import { Modal } from '../dashboard/components/primitives'
import { activeTemplate } from '../folio/site'
import { templateById } from '../templates/registry'
import { ContentPanel } from './ContentPanel'
import { SectionsPanel } from './SectionsPanel'
import { AppearancePanel, TemplatePanel } from './AppearancePanel'
import { FolioSite } from './FolioSite'
import { LiveCanvas } from './LiveCanvas'
import './editor.css'
import './structure.css'

type Area = 'content' | 'sections' | 'appearance' | 'template' | 'preview'

const TABS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: EDIT.content, label: 'Content', icon: PenLine },
  { to: EDIT.sections, label: 'Sections', icon: LayoutPanelTop },
  { to: EDIT.appearance, label: 'Appearance', icon: Palette },
  { to: EDIT.preview, label: 'Preview', icon: Eye },
]

/** Publishing is a future capability: the button explains that and does nothing else. */
function PublishButton({ className }: { className: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} aria-label="Publish Website (not available yet)" onClick={() => setOpen(true)}>
        <Globe aria-hidden="true" strokeWidth={1.5} />
        <span>Publish Website</span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Publish Website">
        <p className="ed-dialog-text">
          Publishing is not available yet. When it arrives, this is where you will put your Folio online and get a link to share.
        </p>
        <p className="ed-dialog-text">For now your Folio is private: nothing has been published and it has no public link.</p>
        <div className="form-actions">
          <button type="button" className="btn btn-primary" data-autofocus onClick={() => setOpen(false)}>
            Got it
          </button>
        </div>
      </Modal>
    </>
  )
}

function SaveControl({ compact }: { compact?: boolean }) {
  const { dirty, save, notify } = useWorkspace()
  return (
    <>
      {!compact && (
        <p className="ed-status" role="status" data-dirty={dirty || undefined}>
          {dirty ? (
            'Unsaved changes'
          ) : (
            <>
              <Check aria-hidden="true" strokeWidth={2} /> Saved
            </>
          )}
        </p>
      )}
      <button
        type="button"
        className={compact ? 'site-bar-btn' : 'btn btn-primary ed-save'}
        data-primary={compact || undefined}
        disabled={!dirty}
        onClick={() => {
          save()
          notify('Saved. My Folio is up to date.')
        }}
      >
        {compact ? <span>{dirty ? 'Save' : 'Saved'}</span> : 'Save'}
      </button>
    </>
  )
}

/** Preview: the actual website with the editor's current changes, full size. */
function Preview({ back }: { back: string }) {
  const { doc } = useWorkspace()
  const navigate = useNavigate()
  const template = templateById(activeTemplate(doc.site))!
  return (
    <div className="site-page">
      <FolioSite doc={doc} />
      <div className="site-bar" role="toolbar" aria-label="Preview">
        <button type="button" className="site-bar-btn" onClick={() => navigate(back)}>
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          <span>Back to editor</span>
        </button>
        <p className="site-bar-note">
          <strong>Preview</strong>
          <span>{template.name} template</span>
        </p>
        <SaveControl compact />
        <PublishButton className="site-bar-btn" />
      </div>
    </div>
  )
}

/**
 * Edit My Folio: the Website Editor. One screen, four areas. Controls sit on the left; the
 * student's actual website stays in view on the right, follows every change as it is made,
 * and can be edited directly: click to edit, drag a section to move it.
 */
export default function EditorPage() {
  const { area, a, b, c } = useParams() as { area?: Area | 'layout'; a?: string; b?: string; c?: string }
  const { doc, dirty, save, discard, notify } = useWorkspace()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop')
  const [leaving, setLeaving] = useState(false)
  // Where Preview returns to: the last place the student was editing.
  const lastEdit = useRef<string>(EDIT.content)
  const panel = useRef<HTMLDivElement>(null)
  const template = templateById(activeTemplate(doc.site))!

  useEffect(() => {
    if (area && area !== 'preview') lastEdit.current = pathname
    document.title = `${area === 'preview' ? 'Preview' : 'Edit My Folio'} — Folio`
    panel.current?.scrollTo(0, 0)
  }, [area, pathname])

  // Closing or reloading the tab with unsaved changes asks first.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (area === 'layout') return <Navigate to={EDIT.sections} replace />
  if (!area || !['content', 'sections', 'appearance', 'template', 'preview'].includes(area)) return <Navigate to={EDIT.content} replace />
  if (area === 'preview') return <Preview back={lastEdit.current} />

  const exit = () => (dirty ? setLeaving(true) : navigate(ROUTES.dashboard))

  return (
    <div className="ed">
      <header className="ed-bar">
        <button type="button" className="ed-back" aria-label="Back to Dashboard" onClick={exit}>
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          <span>Dashboard</span>
        </button>
        <div className="ed-id">
          <h1>Edit My Folio</h1>
          <p>{template.name} template</p>
        </div>
        <nav className="ed-tabs" aria-label="Editor areas">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="ed-tab" data-active={(to === EDIT.appearance && area === 'template') || undefined}>
              <Icon aria-hidden="true" strokeWidth={1.5} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="ed-actions">
          <SaveControl />
          <PublishButton className="btn btn-quiet ed-publish" />
        </div>
      </header>

      <div className="ed-body">
        <div className="ed-panel" ref={panel} key={[area, a, b, c].filter(Boolean).join('/')}>
          {area === 'content' && <ContentPanel />}
          {area === 'sections' && <SectionsPanel />}
          {area === 'appearance' && <AppearancePanel />}
          {area === 'template' && <TemplatePanel />}
        </div>

        <section className="ed-live" aria-label="Your website">
          <div className="ed-live-bar">
            <p>
              <strong>Your website</strong>
              <span>Click anything to edit it. Hover a section to move it.</span>
            </p>
            <div className="segmented ed-device" role="radiogroup" aria-label="Screen size">
              <button type="button" className="segment" role="radio" aria-checked={device === 'desktop'} onClick={() => setDevice('desktop')}>
                <Monitor aria-hidden="true" strokeWidth={1.5} /> Desktop
              </button>
              <button type="button" className="segment" role="radio" aria-checked={device === 'phone'} onClick={() => setDevice('phone')}>
                <Smartphone aria-hidden="true" strokeWidth={1.5} /> Phone
              </button>
            </div>
          </div>
          <LiveCanvas doc={doc} device={device} />
        </section>
      </div>

      <Modal open={leaving} onClose={() => setLeaving(false)} title="Save your changes?">
        <p className="ed-dialog-text">You have changes that are not saved yet. Saving puts them on My Folio.</p>
        <div className="form-actions">
          <button type="button" className="btn btn-text" onClick={() => setLeaving(false)}>
            Keep editing
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              discard()
              navigate(ROUTES.dashboard)
            }}
          >
            Leave without saving
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-autofocus
            onClick={() => {
              save()
              notify('Saved. My Folio is up to date.')
              navigate(ROUTES.dashboard)
            }}
          >
            Save and leave
          </button>
        </div>
      </Modal>
    </div>
  )
}
