import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Eye } from 'lucide-react'
import { ROUTES, templatePreview } from '../routes'
import { useWorkspace } from '../dashboard/store'
import { PageHeader } from '../dashboard/components/primitives'
import { BackLink } from '../dashboard/views/core'
import { folioFromDoc, styleFor } from '../folio/site'
import { SAMPLE_PRESETS, sampleFolio } from '../folio/sample'
import { TEMPLATE_REGISTRY, TemplateRenderer, TemplateThumbnail, templateById, type TemplateId } from './registry'
import './selection.css'

/* ========================= Template selection (Dashboard) ========================= */

export function TemplateSelectionView() {
  const { workspace, dispatch, notify } = useWorkspace()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const sample = useMemo(() => sampleFolio(SAMPLE_PRESETS[1].counts), [])

  // Search results link here with ?t=<id>; open that template's preview directly.
  useEffect(() => {
    const t = params.get('t')
    if (t && templateById(t)) navigate(templatePreview(t), { replace: true })
  }, [params, navigate])

  const choose = (id: TemplateId) => {
    dispatch({ type: 'template/select', id })
    notify(`${templateById(id)!.name} chosen for your Folio.`)
  }

  return (
    <div className="view tsel">
      <PageHeader
        back={<BackLink />}
        title="Templates"
        description="Five ways to tell the same story. Your content stays the same whichever you choose, and you can switch at any time."
      />
      <ul className="tsel-grid">
        {TEMPLATE_REGISTRY.map((t, i) => {
          const selected = workspace.site.templateId === t.id
          return (
            <li key={t.id} className="tsel-card" data-selected={selected || undefined} data-wide={i < 2 || undefined}>
              <div className="tsel-preview">
                <TemplateThumbnail templateId={t.id} folio={sample} ratio={i < 2 ? 16 / 9 : 4 / 3} />
                {/* Sibling link over the live thumbnail, so the template's own links are never nested inside it */}
                <Link to={templatePreview(t.id)} className="tsel-cover" aria-label={`Preview ${t.name}`}>
                  <span className="tsel-open">
                    <Eye aria-hidden="true" strokeWidth={1.5} /> Preview
                  </span>
                </Link>
              </div>
              <div className="tsel-body">
                <div className="tsel-title">
                  <h2>{t.name}</h2>
                  <span className="tsel-kind">{t.personality}</span>
                </div>
                <p className="tsel-desc">{t.description}</p>
                <p className="tsel-fit">{t.suitedFor}</p>
                <div className="tsel-actions">
                  <Link to={templatePreview(t.id)} className="btn btn-quiet">
                    Preview
                  </Link>
                  {selected ? (
                    <span className="tsel-chosen" role="status">
                      <Check aria-hidden="true" strokeWidth={2} /> Your template
                    </span>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => choose(t.id)}>
                      Choose Template
                    </button>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="fine-print">Previews use neutral sample content. Your own pieces are never shown until you choose to.</p>
    </div>
  )
}

/* ========================= Full-screen template preview ========================= */

export function TemplatePreviewPage() {
  const { templateId } = useParams()
  const navigate = useNavigate()
  const { workspace, saved, dispatch, notify, totalPieces } = useWorkspace()
  const meta = templateById(templateId)
  const [content, setContent] = useState<string>('balanced')

  useEffect(() => {
    if (!meta) navigate(ROUTES.templates, { replace: true })
  }, [meta, navigate])

  useEffect(() => {
    if (meta) document.title = `${meta.name} preview — Folio`
    window.scrollTo(0, 0)
  }, [meta])

  const folio = useMemo(() => {
    if (content === 'mine') return folioFromDoc(saved)
    const preset = SAMPLE_PRESETS.find((p) => p.id === content) ?? SAMPLE_PRESETS[1]
    return sampleFolio(preset.counts, preset.images !== false)
  }, [content, saved])

  if (!meta) return null
  const selected = workspace.site.templateId === meta.id

  return (
    <div className="tprev">
      <div className="tprev-stage" key={`${meta.id}-${content}`}>
        <TemplateRenderer templateId={meta.id} folio={folio} mode="full" look={content === 'mine' ? styleFor(saved.site, meta.id) : undefined} />
      </div>

      <div className="tprev-bar" role="toolbar" aria-label="Template preview controls">
        <Link to={ROUTES.templates} className="tprev-back">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
          <span>Templates</span>
        </Link>

        <div className="tprev-switch" role="radiogroup" aria-label="Template">
          {TEMPLATE_REGISTRY.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={t.id === meta.id} onClick={() => navigate(templatePreview(t.id), { replace: true })}>
              {t.name}
            </button>
          ))}
        </div>

        <label className="tprev-content">
          <span>Content</span>
          <select value={content} onChange={(e) => setContent(e.target.value)}>
            {SAMPLE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                Sample: {p.label}
              </option>
            ))}
            <option value="mine">Your content ({totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'})</option>
          </select>
        </label>

        {selected ? (
          <span className="tprev-chosen" role="status">
            <Check aria-hidden="true" strokeWidth={2} /> Your template
          </span>
        ) : (
          <button
            type="button"
            className="tprev-choose"
            onClick={() => {
              dispatch({ type: 'template/select', id: meta.id })
              notify(`${meta.name} chosen for your Folio.`)
            }}
          >
            Choose Template <ArrowRight aria-hidden="true" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  )
}
