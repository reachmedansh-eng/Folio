import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Eye } from 'lucide-react'
import { ROUTES, examplePage } from '../../routes'
import { EXAMPLE_FOLIOS, exampleById } from '../../folio/examples'
import { folioFromDoc } from '../../folio/site'
import { TemplateRenderer, TemplateThumbnail, templateById } from '../../templates/registry'
import '../../templates/selection.css'
import '../../editor/editor.css'
import { PageHeader } from '../components/primitives'
import { useWorkspace } from '../store'
import { BackLink } from './core'

/* ============================ Explore Examples ============================ */

/** Five example Folios, one per template, each a complete website drawn by the real renderer. */
export function ExamplesView() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const folios = useMemo(() => EXAMPLE_FOLIOS.map((e) => ({ e, folio: folioFromDoc(e.doc), template: templateById(e.templateId)! })), [])

  // Search results link here with ?e=<id>; open that example directly.
  useEffect(() => {
    const e = exampleById(params.get('e') ?? undefined)
    if (e) navigate(examplePage(e.id), { replace: true })
  }, [params, navigate])

  return (
    <div className="view tsel">
      <PageHeader back={<BackLink />} title="Explore Examples" description="Five complete Folios, one for each template. Open any of them and scroll it the way a visitor would." />
      <ul className="tsel-grid">
        {folios.map(({ e, folio, template }, i) => (
          <li key={e.id} className="tsel-card" data-wide={i < 2 || undefined}>
            <div className="tsel-preview">
              <TemplateThumbnail templateId={e.templateId} folio={folio} ratio={i < 2 ? 16 / 9 : 4 / 3} />
              <Link to={examplePage(e.id)} className="tsel-cover" aria-label={`Open ${e.name}’s Folio`}>
                <span className="tsel-open">
                  <Eye aria-hidden="true" strokeWidth={1.5} /> Open Folio
                </span>
              </Link>
            </div>
            <div className="tsel-body">
              <div className="tsel-title">
                <h2>{e.name}</h2>
                <span className="tsel-kind">{template.name} template</span>
              </div>
              <p className="tsel-desc">{e.summary}</p>
              <p className="tsel-fit">
                {e.focus} · {e.level} · Strongest in {e.highlights.join(', ')}
              </p>
              <div className="tsel-actions">
                <Link to={examplePage(e.id)} className="btn btn-primary">
                  Open Folio <ArrowRight aria-hidden="true" strokeWidth={1.75} />
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="fine-print">These students are fictional. Their names, schools and work were written to show what each template can do.</p>
    </div>
  )
}

/* ============================ One example, full size ============================ */

export function ExamplePage() {
  const { exampleId } = useParams()
  const navigate = useNavigate()
  const { workspace, dispatch, notify } = useWorkspace()
  const example = exampleById(exampleId)
  const folio = useMemo(() => (example ? folioFromDoc(example.doc) : null), [example])

  useEffect(() => {
    if (!example) navigate(ROUTES.examples, { replace: true })
    else document.title = `${example.name}: example Folio — Folio`
  }, [example, navigate])

  if (!example || !folio) return null
  const template = templateById(example.templateId)!
  const mine = workspace.site.templateId === example.templateId

  return (
    <div className="site-page">
      <div className="site-stage" key={example.id}>
        <TemplateRenderer templateId={example.templateId} folio={folio} mode="full" />
      </div>
      <div className="site-bar" role="toolbar" aria-label="Example Folio">
        <Link to={ROUTES.examples} className="site-bar-btn">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          <span>Examples</span>
        </Link>
        <p className="site-bar-note">
          <strong>Example: {template.name}</strong>
          <span>A fictional student</span>
        </p>
        {mine ? (
          <span className="site-bar-btn" role="status">
            <Check aria-hidden="true" strokeWidth={2} />
            <span>Your template</span>
          </span>
        ) : (
          <button
            type="button"
            className="site-bar-btn"
            data-primary
            onClick={() => {
              dispatch({ type: 'template/select', id: example.templateId })
              notify(`${template.name} chosen for your Folio.`)
            }}
          >
            <span>Use {template.name}</span>
          </button>
        )}
      </div>
    </div>
  )
}
