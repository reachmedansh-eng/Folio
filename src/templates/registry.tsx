import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ComponentType, type LazyExoticComponent } from 'react'
import type { FolioData } from '../folio/model'
import type { TemplateStyle } from '../folio/site'
import type { RenderMode, RenderSettings, TemplateProps } from './kit'
import { TEMPLATE_OPTIONS, resolveStyle, styleCss } from './options'
import { fitFactor, loadFont } from './fonts'
import { TEMPLATE_INFO, type TemplateId, type TemplateInfo } from './meta'
import './host.css'

/**
 * The five official Folio templates. Each renderer is independent and lazy-loaded; all of them
 * take the same FolioData, so switching templates never touches stored content.
 */
export type { TemplateId } from './meta'

export interface TemplateMeta extends TemplateInfo {
  Renderer: LazyExoticComponent<ComponentType<TemplateProps>>
}

const RENDERERS: Record<TemplateId, LazyExoticComponent<ComponentType<TemplateProps>>> = {
  maison: lazy(() => import('./maison/Maison')),
  vertex: lazy(() => import('./vertex/Vertex')),
  linen: lazy(() => import('./linen/Linen')),
  monarch: lazy(() => import('./monarch/Monarch')),
  atelier: lazy(() => import('./atelier/Atelier')),
}

export const TEMPLATE_REGISTRY: TemplateMeta[] = TEMPLATE_INFO.map((t) => ({ ...t, Renderer: RENDERERS[t.id] }))

export const templateById = (id: string | null | undefined) => TEMPLATE_REGISTRY.find((t) => t.id === id)

/**
 * Renders any template for any Folio data. The host provides container sizing and fonts, and
 * applies the student's appearance choices (`look`) without the template knowing about them.
 */
export function TemplateRenderer({ templateId, folio, mode, look }: { templateId: TemplateId; folio: FolioData; mode: RenderMode; look?: TemplateStyle }) {
  const meta = templateById(templateId) ?? TEMPLATE_REGISTRY[0]
  const R = meta.Renderer
  const scope = useId().replace(/[^a-zA-Z0-9]/g, '')
  const css = useMemo(() => (look ? styleCss(`.tpl-host[data-look="${scope}"]`, meta.id, look) : ''), [look, meta.id, scope])
  // A chosen font is fetched on demand, then fitted headings are rescaled to its width.
  const fontId = look ? resolveStyle(meta.id, look).font : null
  const baseFont = TEMPLATE_OPTIONS[meta.id].fontBase
  const [fit, setFit] = useState(1)
  useEffect(() => {
    if (!fontId || fontId === TEMPLATE_OPTIONS[meta.id].fonts[0]) return setFit(1)
    let on = true
    Promise.all([loadFont(fontId), loadFont(baseFont)]).then(() => on && setFit(fitFactor(fontId, baseFont)))
    return () => {
      on = false
    }
  }, [fontId, baseFont, meta.id])
  const settings = useMemo<RenderSettings | undefined>(() => {
    if (!look) return undefined
    const s = resolveStyle(meta.id, look)
    return { projects: s.projects, nav: s.nav, order: s.order }
  }, [look, meta.id])
  return (
    <div className="tpl-host" data-template={meta.id} data-mode={mode} data-look={scope} style={fit === 1 ? undefined : ({ ['--tpl-fit']: fit } as CSSProperties)}>
      {css && <style>{css}</style>}
      <Suspense fallback={<div className="tpl-loading" />}>
        <R folio={folio} mode={mode} settings={settings} />
      </Suspense>
    </div>
  )
}

/**
 * A live, static rendering of the template's first viewport, scaled into its box.
 * It is the real renderer at a 1440px canvas, not a screenshot.
 */
export function TemplateThumbnail({ templateId, folio, ratio = 16 / 10, look }: { templateId: TemplateId; folio: FolioData; ratio?: number; look?: TemplateStyle }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const CANVAS = 1440
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / CANVAS))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="tpl-thumb" style={{ aspectRatio: String(ratio) }} aria-hidden="true" inert>
      {scale > 0 && (
        <div className="tpl-thumb-canvas" style={{ width: CANVAS, height: CANVAS / ratio, transform: `scale(${scale})`, ['--tpl-vh' as string]: `${CANVAS / ratio / 100}px` }}>
          <TemplateRenderer templateId={templateId} folio={folio} mode="thumbnail" look={look} />
        </div>
      )}
    </div>
  )
}

/**
 * The whole website, rendered statically at a fixed canvas width and scaled to fit its box.
 * The editor uses it beside the controls: the real renderer with the student's content and
 * choices, scrollable from top to bottom, without scroll-driven motion.
 */
export function TemplateScaled({ templateId, folio, look, canvas = 1440, interactive = false }: { templateId: TemplateId; folio: FolioData; look?: TemplateStyle; canvas?: number; interactive?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ scale: 0, view: 0, height: 0 })
  useEffect(() => {
    const el = box.current
    if (!el) return
    // The scaled view scrolls inside its own box; pictures load straight away rather than waiting to be scrolled to.
    const eager = () => inner.current?.querySelectorAll('img[loading="lazy"]').forEach((img) => ((img as HTMLImageElement).loading = 'eager'))
    const mo = new MutationObserver(eager)
    if (inner.current) mo.observe(inner.current, { childList: true, subtree: true })
    eager()
    const measure = () => {
      const scale = el.clientWidth / canvas
      setSize((s) => ({ scale, view: el.clientHeight / scale, height: inner.current?.offsetHeight ?? s.height }))
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (inner.current) ro.observe(inner.current)
    measure()
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [canvas, size.scale > 0])
  return (
    <div ref={box} className="tpl-scaled">
      <div style={{ height: size.height * size.scale, position: 'relative', overflow: 'hidden' }}>
        {size.scale > 0 && (
          <div ref={inner} className="tpl-scaled-canvas" style={{ width: canvas, transform: `scale(${size.scale})`, ['--tpl-vh' as string]: `${size.view / 100}px` }} data-interactive={interactive || undefined} inert={!interactive}>
            <TemplateRenderer templateId={templateId} folio={folio} mode="thumbnail" look={look} />
          </div>
        )}
      </div>
    </div>
  )
}
