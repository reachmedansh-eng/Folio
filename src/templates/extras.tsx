import { extraInfo } from '../folio/extras'
import type { ExtraItem, ExtraSection } from '../folio/model'
import { MediaFrame } from './kit'
import type { TemplateId } from './meta'
import { layoutFor } from './options'

/**
 * The body of an optional website section, drawn in one of the structured layouts the current
 * template offers. Templates wrap it in their own section heading and style it through the
 * `--tx-*` properties, so a gallery in Atelier and a gallery in Monarch share content but not
 * a look. Items are placed by the layout; nothing here is positioned by the student.
 */

/** "name@school.org" → mailto:, "site.com" → https://site.com */
export function href(link: string): string {
  const v = link.trim()
  if (!v) return ''
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`
  return `https://${v}`
}

const shown = (link: string) => link.trim().replace(/^(https?:\/\/|mailto:)/i, '').replace(/\/$/, '')

const RATIO: Record<string, number> = { lead: 4 / 5, grid: 4 / 5, two: 3 / 2, feature: 16 / 9, list: 3 / 2 }

function Linked({ item, children }: { item: ExtraItem; children: React.ReactNode }) {
  const to = href(item.link)
  return to ? (
    <a href={to} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <>{children}</>
  )
}

export function ExtraBody({ section, template }: { section: ExtraSection; template: TemplateId }) {
  const { kind } = extraInfo(section.type)
  const layout = layoutFor(template, kind, section.layout)
  const items = section.items
  const paragraphs = section.text.split(/\n+/).map((p) => p.trim()).filter(Boolean)

  if (kind === 'text')
    return (
      <div className="tx tx-text" data-layout={layout}>
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    )

  if (kind === 'media')
    return (
      <ul className="tx tx-media" data-layout={layout} data-count={items.length}>
        {items.map((it) => (
          <li key={it.id} className="tx-item" data-entry={it.id}>
            {it.media?.src && (
              <div className="tx-pic" style={{ ['--tx-ratio' as string]: String(RATIO[layout] ?? 1.5) }}>
                <MediaFrame media={it.media} label="Picture" />
              </div>
            )}
            {(it.title || it.text) && (
              <div className="tx-cap">
                {it.title && (
                  <h3 className="tx-title">
                    <Linked item={it}>{it.title}</Linked>
                  </h3>
                )}
                {it.text && <p className="tx-text">{it.text}</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    )

  if (kind === 'record')
    return (
      <ol className="tx tx-record" data-layout={layout} data-count={items.length}>
        {items.map((it) => (
          <li key={it.id} className="tx-item" data-entry={it.id}>
            <span className="tx-date">{it.date}</span>
            <div className="tx-main">
              <h3 className="tx-title">
                <Linked item={it}>{it.title}</Linked>
              </h3>
              {it.meta && <p className="tx-meta">{it.meta}</p>}
              {it.text && <p className="tx-text">{it.text}</p>}
            </div>
          </li>
        ))}
      </ol>
    )

  if (kind === 'quote')
    return (
      <ul className="tx tx-quote" data-layout={layout} data-count={items.length}>
        {items.map((it) => (
          <li key={it.id} className="tx-item" data-entry={it.id}>
            <blockquote>
              <p>{it.text}</p>
            </blockquote>
            {(it.title || it.meta) && (
              <p className="tx-by">
                <strong>{it.title}</strong>
                {it.meta && <span>{it.meta}</span>}
              </p>
            )}
          </li>
        ))}
      </ul>
    )

  return (
    <div className="tx tx-links-wrap">
      {paragraphs.length > 0 && (
        <div className="tx-lede">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      <ul className="tx-links" data-layout={layout}>
        {items.map((it) => (
          <li key={it.id} className="tx-item" data-entry={it.id}>
            {it.link ? (
              <a className="tx-title" href={href(it.link)} target="_blank" rel="noreferrer">
                {it.title || shown(it.link)}
              </a>
            ) : (
              <span className="tx-title">{it.title}</span>
            )}
            <span className="tx-text">{it.text || (it.title && it.link ? shown(it.link) : '')}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Number of things a section shows, for templates that count their sections' contents. */
export const extraCount = (s: ExtraSection) => s.items.length || 1
