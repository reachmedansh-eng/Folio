import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { ExtraSection, Media } from '../../folio/model'
import { MediaFrame, extraOf, firstSentence, fitSize, gsap, hasAny, joined, pageOrder, tagged, useTemplateMotion, years, type TemplateProps } from '../kit'
import { ExtraBody, extraCount, href } from '../extras'
import { extraInfo } from '../../folio/extras'
import './monarch.css'

/** Movable sections, in Monarch's own order. The masthead, cover story, author note and footer stay in place. */
const CORE = ['works', 'honours', 'offices', 'competencies', 'pursuits']

/**
 * MONARCH — the quarterly.
 * A student's Folio set like a serious journal of affairs: their name stacked as the masthead,
 * an issue strip between rules, a cover story where the portrait is the picture and the
 * headline and introduction are the story, then sections set as the journal sets its own:
 * italic burgundy labels, regular-weight serif headlines, blue-grey standfirsts, hairlines.
 * Recognition sits on a navy band; roles keep their tenure chart; the issue ends on a note
 * about the author. Nothing is invented: every headline is the student's own entry.
 */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const yearOf = (s: string) => years(s)?.[1] ?? 0
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'F'

const Arrow = () => (
  <svg className="mo-arrow" viewBox="0 0 14 10" aria-hidden="true">
    <path d="M0 5h12.5M8.5 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.1" />
  </svg>
)

/** The cover picture: the student's portrait, or a designed navy cover with their initials. */
function Cover({ media, name }: { media: Media | null; name: string }) {
  return media?.src ? (
    <MediaFrame media={media} className="mo-cover" label="Portrait" priority style={{ aspectRatio: '2 / 3' }} />
  ) : (
    <div className="mo-cover mo-cover-none" role="img" aria-label={`${name}, no photo added`}>
      <span className="mo-cover-mark" aria-hidden="true">
        {initials(name)}
      </span>
      <span className="mo-cover-rule" aria-hidden="true" />
      <span className="mo-cover-name" aria-hidden="true">
        {name}
      </span>
    </div>
  )
}

/** A section's label, set as the journal sets its departments: italic, in the accent, on a hairline. */
function Label({ id, title, count, dark = false }: { id: string; title: string; count?: number; dark?: boolean }) {
  return (
    <header className="mo-label" data-dark={dark || undefined}>
      <h2 id={id} className="mo-label-t">
        {title}
      </h2>
      <span className="mo-label-rule" aria-hidden="true" />
      {count !== undefined && count > 0 && (
        <p className="mo-label-n">
          {WORDS[count] ?? count} {count === 1 ? 'entry' : 'entries'}
        </p>
      )}
    </header>
  )
}

interface Story {
  id: string
  title: string
  stand: string
  meta: string
  pic: Media | null
  to: string
  year: number
}

export default function Monarch({ folio, mode, settings }: TemplateProps) {
  const root = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLElement>(null)
  const { identity: me } = folio
  const full = mode === 'full'
  const showBar = full && settings?.nav !== false
  const [stuck, setStuck] = useState(false)

  const contact = folio.extras.find((x) => x.type === 'contact' && !x.hidden)
  const mail = contact?.items.map((i) => i.link.trim()).find((l) => /@/.test(l)) ?? ''

  const offices = useMemo(
    () =>
      [...folio.leadership.map((r) => ({ ...r, kind: 'Leadership' as const })), ...folio.experiences.map((r) => ({ ...r, kind: 'Experience' as const }))].sort(
        (a, b) => Number(/present|now|current/i.test(b.timeframe)) - Number(/present|now|current/i.test(a.timeframe)) || yearOf(b.timeframe) - yearOf(a.timeframe),
      ),
    [folio],
  )
  const officesTitle = folio.leadership.length && folio.experiences.length ? 'Leadership and Experience' : folio.leadership.length ? 'Leadership' : 'Experience'
  const pursuits = folio.interests.length + folio.extracurriculars.length
  const pursuitsTitle = folio.interests.length && folio.extracurriculars.length ? 'Interests and Activities' : folio.interests.length ? 'Interests' : 'Activities'
  const honours = useMemo(() => [...folio.achievements].sort((a, b) => yearOf(b.date) - yearOf(a.date)), [folio])

  // Tenure chart: every role on one year ruler.
  const tenure = useMemo(() => {
    const spans = offices.map((o) => ({ o, y: years(o.timeframe) })).filter((s): s is { o: (typeof offices)[number]; y: [number, number] } => Boolean(s.y))
    if (spans.length < 2) return null
    const lo = Math.min(...spans.map((s) => s.y[0]))
    const hi = Math.max(...spans.map((s) => s.y[1])) + 1
    return { spans, lo, hi: Math.max(hi, lo + 2) }
  }, [offices])

  const areas = useMemo(() => {
    const m = new Map<string, typeof folio.skills>()
    for (const s of folio.skills) m.set(s.area.trim() || 'Skills', [...(m.get(s.area.trim() || 'Skills') ?? []), s])
    return [...m.entries()]
  }, [folio])

  // Skills read as a run-in index; their contexts become numbered notes beneath it.
  const notes = areas.flatMap(([, list]) => list).filter((s) => s.context.trim())
  const noteOf = new Map(notes.map((s, n) => [s.id, n + 1]))

  // The cover story's companion list: the student's latest real entries, newest first.
  const latest: Story[] = [
    ...folio.projects.map((p) => ({ id: p.id, title: p.title, stand: p.description ? firstSentence(p.description) : '', meta: joined(['Project', p.date], ' · '), pic: p.media?.src ? p.media : null, to: '#mo-works', year: yearOf(p.date) })),
    ...folio.achievements.map((a) => ({ id: a.id, title: a.title, stand: a.organisation, meta: joined(['Achievement', a.date], ' · '), pic: a.media?.src ? a.media : null, to: '#mo-honours', year: yearOf(a.date) })),
    ...offices.map((o) => ({ id: o.id, title: o.role, stand: o.organisation, meta: joined([o.kind, o.timeframe], ' · '), pic: null, to: '#mo-offices', year: /present|now|current/i.test(o.timeframe) ? 9999 : yearOf(o.timeframe) })),
  ]
    .sort((a, b) => b.year - a.year)
    .slice(0, 3)

  const present: Record<string, boolean> = { works: folio.projects.length > 0, honours: honours.length > 0, offices: offices.length > 0, competencies: folio.skills.length > 0, pursuits: pursuits > 0 }
  const order = pageOrder(CORE, folio, settings?.order).filter((t) => (extraOf(folio, t) ? true : present[t]))
  const SHORT: Record<string, string> = { works: 'Projects', honours: 'Achievements', offices: folio.leadership.length ? 'Leadership' : 'Experience', competencies: 'Skills', pursuits: folio.interests.length ? 'Interests' : 'Activities' }
  const links = [
    ...order.map((t) => {
      const x = extraOf(folio, t)
      return x ? { id: `mo-x-${x.id}`, label: x.title } : { id: `mo-${t}`, label: SHORT[t]! }
    }),
    { id: 'mo-author', label: 'About' },
  ]
  const half = Math.ceil(links.length / 2)

  const words = me.name.trim().split(/\s+/).filter(Boolean)
  const mast = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)!] : [me.name]
  const longest = mast.reduce((a, w) => (w.length > a.length ? w : a), '')
  const statement = me.headline.trim() || firstSentence(me.intro)
  const stand = me.headline.trim() ? firstSentence(me.intro) : me.intro.trim().slice(firstSentence(me.intro).length).trim()
  const facts = joined([me.level, me.school], ', ')
  const sheet = [
    me.level && ['Level', me.level, ''],
    me.school && ['School', me.school, ''],
    me.location && ['Based in', me.location, ''],
    mail && ['Write to', mail, href(mail)],
  ].filter(Boolean) as [string, string, string][]

  // The compact bar appears once the masthead has scrolled away.
  useEffect(() => {
    const el = head.current
    if (!showBar || !el) return
    const io = new IntersectionObserver(([e]) => setStuck(!e?.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => io.disconnect()
  }, [showBar])

  useTemplateMotion(root, mode, (q) => {
    const once = (trigger: Element, start = 'top 88%') => ({ trigger, start, once: true })
    const out = 'expo.out'
    gsap.from(q('.mo-mast-line'), { yPercent: 40, opacity: 0, duration: 1.1, ease: out, stagger: 0.08, delay: 0.05 })
    gsap.from(q('.mo-head-nav'), { opacity: 0, duration: 0.8, ease: 'power2.out', delay: 0.35 })
    gsap.from(q('.mo-strip-rule'), { scaleX: 0, duration: 1.2, ease: 'expo.inOut', delay: 0.2 })
    gsap.from(q('.mo-lead-text > *'), { y: 16, opacity: 0, duration: 1, ease: out, stagger: 0.08, delay: 0.35 })
    q('.mo-lead .mo-cover').forEach((c) => gsap.from(c, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', delay: 0.25 }))
    gsap.from(q('.mo-lead-list .mo-list > li'), { y: 14, opacity: 0, duration: 0.9, ease: out, stagger: 0.1, delay: 0.55 })
    // Department rules draw across before their stories arrive.
    q('.mo-label').forEach((l) => {
      const tl = gsap.timeline({ scrollTrigger: once(l) })
      tl.from(l.querySelector('.mo-label-t'), { y: 10, opacity: 0, duration: 0.7, ease: out }).from(l.querySelector('.mo-label-rule'), { scaleX: 0, transformOrigin: 'left center', duration: 1.1, ease: 'expo.inOut' }, 0.05)
    })
    // Pictures open from the top edge, like a page turned down.
    // The index reads in: each run of skills arrives name by name.
    q('.mo-index-row').forEach((row) => {
      const tl = gsap.timeline({ scrollTrigger: once(row) })
      tl.from(row.querySelector('.mo-index-area'), { x: -16, opacity: 0, duration: 0.8, ease: out }).from(row.querySelectorAll('.mo-run, .mo-sep'), { opacity: 0.12, y: 8, duration: 0.6, ease: out, stagger: 0.05 }, 0.1)
    })
    // The photo essay: pictures drift slower than the page, numerals slide in from the margin.
    q('.mo-essay-pic img').forEach((img) => gsap.fromTo(img, { yPercent: -6, scale: 1.14 }, { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }))
    q('.mo-essay-n').forEach((n) => gsap.from(n, { xPercent: -30, opacity: 0, duration: 1.1, ease: out, scrollTrigger: once(n) }))
    // The record and the fact sheet are ruled in line by line.
    q('.mo-table tbody tr, .mo-facts > div').forEach((r) => gsap.from(r, { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.9, ease: 'expo.inOut', scrollTrigger: once(r, 'top 92%') }))
    q('.mo-sec .tx-pic, .mo-sec .tx-quote .tx-item').forEach((p) => gsap.from(p, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut', scrollTrigger: once(p, 'top 88%') }))
    q('.mo-sec .mo-pic').forEach((p) => gsap.from(p, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.2, ease: 'expo.inOut', scrollTrigger: once(p, 'top 85%') }))
    q('[data-mo-in]').forEach((el) => gsap.from(el, { y: 18, opacity: 0, duration: 0.9, ease: out, scrollTrigger: once(el) }))
    q('.mo-bar').forEach((b, i) => gsap.from(b, { scaleX: 0, transformOrigin: 'left center', duration: 1.1, delay: i * 0.07, ease: out, scrollTrigger: once(q('.mo-tenure')[0] ?? b, 'top 80%') }))
    q('.mo-foot-mast').forEach((f) => gsap.from(f, { yPercent: 30, opacity: 0, duration: 1.2, ease: out, scrollTrigger: once(f, 'top 95%') }))
  })

  const extra = (x: ExtraSection, i: number) => (
    <section id={`mo-x-${x.id}`} className="mo-sec" data-kind={extraInfo(x.type).kind} data-type={x.type} data-band={x.type !== 'contact' && i % 2 ? 'tint' : undefined} data-section={`x:${x.id}`} aria-labelledby={`mo-xh-${x.id}`}>
      <div className="mo-wrap">
        <Label id={`mo-xh-${x.id}`} title={x.title} count={x.items.length ? extraCount(x) : undefined} />
        <div className="mo-xsec" data-mo-in>
          <ExtraBody section={x} template="monarch" />
        </div>
      </div>
    </section>
  )

  const [leadWork, ...moreWork] = folio.projects
  const blocks: Record<string, ReactNode> = {
    works: leadWork && (
      <section id="mo-works" className="mo-sec" aria-labelledby="mo-h-works">
        <div className="mo-wrap">
          <Label id="mo-h-works" title="Projects" count={folio.projects.length} />
          <article className="mo-feature" data-entry={leadWork.id} data-pic={leadWork.media?.src ? true : undefined}>
            {leadWork.media?.src && (
              <div className="mo-pic">
                <MediaFrame media={leadWork.media} label="Project picture" style={{ aspectRatio: '3 / 2' }} />
              </div>
            )}
            <div className="mo-feature-text" data-mo-in>
              <h3 className="mo-feature-title">{leadWork.title}</h3>
              {joined([leadWork.category, leadWork.date], ' · ') && <p className="mo-caps">{joined([leadWork.category, leadWork.date], ' · ')}</p>}
              {leadWork.description && <p className="mo-body">{leadWork.description}</p>}
              {leadWork.supporting && <p className="mo-pull">{leadWork.supporting}</p>}
              {leadWork.technologies.length > 0 && (
                <p className="mo-made-with">
                  <span className="mo-caps">Made with</span> {leadWork.technologies.join(', ')}
                </p>
              )}
              {leadWork.link && (
                <a className="mo-more" href={href(leadWork.link)} target="_blank" rel="noreferrer">
                  See the project <Arrow />
                </a>
              )}
            </div>
          </article>
          {moreWork.length > 0 && (
            <ul className="mo-cards" data-count={moreWork.length}>
              {moreWork.map((p) => (
                <li key={p.id} className="mo-card" data-entry={p.id} data-mo-in>
                  {p.media?.src && (
                    <div className="mo-pic">
                      <MediaFrame media={p.media} label="Project picture" style={{ aspectRatio: '3 / 2' }} />
                    </div>
                  )}
                  <h3 className="mo-card-title">
                    {p.link ? (
                      <a href={href(p.link)} target="_blank" rel="noreferrer">
                        {p.title}
                      </a>
                    ) : (
                      p.title
                    )}
                  </h3>
                  {p.description && <p className="mo-stand">{p.description}</p>}
                  {p.supporting && <p className="mo-note">{p.supporting}</p>}
                  {joined([p.category, p.date], ' · ') && <p className="mo-caps">{joined([p.category, p.date], ' · ')}</p>}
                  {p.technologies.length > 0 && <p className="mo-made-with">{p.technologies.join(', ')}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    ),
    honours: honours.length > 0 && (
      <section id="mo-honours" className="mo-sec" data-band="navy" aria-labelledby="mo-h-honours">
        <div className="mo-wrap">
          <Label id="mo-h-honours" title="Achievements" count={honours.length} dark />
          <ol className="mo-contents" data-count={honours.length}>
            {honours.map((a, i) => (
              <li key={a.id} className="mo-honour" data-entry={a.id} data-mo-in>
                <p className="mo-honour-year">{years(a.date)?.[1] ?? a.date}</p>
                <div>
                  {i === 0 && honours.length > 1 && <p className="mo-honour-flag">Most recent</p>}
                  <h3 className="mo-honour-title">
                    {a.link ? (
                      <a href={href(a.link)} target="_blank" rel="noreferrer">
                        {a.title}
                      </a>
                    ) : (
                      a.title
                    )}
                  </h3>
                  {a.organisation && <p className="mo-caps">{a.organisation}</p>}
                  {a.description && <p className="mo-stand">{a.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    offices: offices.length > 0 && (
      <section id="mo-offices" className="mo-sec" data-band="tint" aria-labelledby="mo-h-offices">
        <div className="mo-wrap">
          <Label id="mo-h-offices" title={officesTitle} count={offices.length} />
          {tenure && (
            <figure className="mo-tenure" data-mo-in>
              <figcaption className="mo-tenure-cap">
                <span className="mo-caps">Tenure by year</span>
                <span className="mo-legend">
                  {folio.leadership.length > 0 && (
                    <span>
                      <i data-kind="Leadership" /> Leadership
                    </span>
                  )}
                  {folio.experiences.length > 0 && (
                    <span>
                      <i data-kind="Experience" /> Experience
                    </span>
                  )}
                </span>
              </figcaption>
              <div className="mo-years" aria-hidden="true">
                {Array.from({ length: tenure.hi - tenure.lo }, (_, k) => (
                  <span key={k} style={{ left: `${((k + 0.5) / (tenure.hi - tenure.lo)) * 100}%` }}>
                    {tenure.lo + k}
                  </span>
                ))}
              </div>
              <ul className="mo-tenure-rows">
                {tenure.spans.map(({ o, y }) => (
                  <li key={o.id} className="mo-tenure-row">
                    <p className="mo-tenure-label">
                      {o.role}
                      {o.organisation && <span>{o.organisation}</span>}
                    </p>
                    <div className="mo-track">
                      <span className="mo-bar" data-kind={o.kind} title={o.timeframe} style={{ left: `${((y[0] - tenure.lo) / (tenure.hi - tenure.lo)) * 100}%`, width: `${((y[1] + 1 - y[0]) / (tenure.hi - tenure.lo)) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </figure>
          )}
          <ol className="mo-columns" data-count={offices.length}>
            {offices.map((o) => (
              <li key={o.id} className="mo-column" data-entry={o.id} data-mo-in>
                <p className="mo-kicker">{o.kind}</p>
                <h3 className="mo-card-title">{o.role}</h3>
                {joined([o.organisation, o.timeframe], ' · ') && <p className="mo-caps">{joined([o.organisation, o.timeframe], ' · ')}</p>}
                {o.description && <p className="mo-stand">{o.description}</p>}
                {o.contribution && <p className="mo-note">{o.contribution}</p>}
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    competencies: folio.skills.length > 0 && (
      <section id="mo-competencies" className="mo-sec" aria-labelledby="mo-h-competencies">
        <div className="mo-wrap">
          <Label id="mo-h-competencies" title="Skills" count={folio.skills.length} />
          <div className="mo-index">
            {areas.map(([area, list]) => (
              <div key={area} className="mo-index-row">
                <h3 className="mo-index-area">{area}</h3>
                <p className="mo-index-run">
                  {list.map((s, k) => (
                    <Fragment key={s.id}>
                      <span className="mo-run" data-entry={s.id}>
                        {s.name}
                        {noteOf.has(s.id) && (
                          <a className="mo-sup" href={`#mo-n-${s.id}`} aria-label={`Note ${noteOf.get(s.id)}`}>
                            {noteOf.get(s.id)}
                          </a>
                        )}
                      </span>
                      {k < list.length - 1 && <span className="mo-sep" aria-hidden="true" />}{' '}
                    </Fragment>
                  ))}
                </p>
              </div>
            ))}
          </div>
          {notes.length > 0 && (
            <div className="mo-notes" data-mo-in>
              <h3 className="mo-caps">Notes</h3>
              <ol>
                {notes.map((s, n) => (
                  <li key={s.id} id={`mo-n-${s.id}`}>
                    <span className="mo-note-n">{n + 1}</span>
                    <p>
                      <span className="mo-note-k">{s.name}.</span> {s.context}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>
    ),
    pursuits: pursuits > 0 && (
      <section id="mo-pursuits" className="mo-sec" data-band="tint" aria-labelledby="mo-h-pursuits">
        <div className="mo-wrap">
          <Label id="mo-h-pursuits" title={pursuitsTitle} count={pursuits} />
          {folio.interests.length > 0 && (
            <ol className="mo-essays">
              {folio.interests.map((it, i) => (
                <li key={it.id} className="mo-essay" data-entry={it.id} data-pic={it.media?.src ? true : undefined} data-flip={i % 2 ? true : undefined}>
                  {it.media?.src && (
                    <div className="mo-essay-pic mo-pic">
                      <MediaFrame media={it.media} label="Picture" style={{ aspectRatio: '4 / 3' }} />
                    </div>
                  )}
                  <div className="mo-essay-text" data-mo-in>
                    <p className="mo-essay-n" aria-hidden="true">
                      {ROMAN[i]}
                    </p>
                    <h3 className="mo-essay-title">{it.name}</h3>
                    {it.description && <p className="mo-essay-stand">{it.description}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {folio.extracurriculars.length > 0 && (
            <div className="mo-record" data-alone={folio.interests.length === 0 || undefined}>
              {folio.interests.length > 0 && (
                <header className="mo-record-h">
                  <h3 className="mo-record-t">Activities</h3>
                  <span className="mo-label-rule" aria-hidden="true" />
                </header>
              )}
              <table className="mo-table">
                <thead>
                  <tr>
                    <th scope="col">Activity</th>
                    <th scope="col">Role</th>
                    <th scope="col">Years</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {folio.extracurriculars.map((x) => (
                    <tr key={x.id} data-entry={x.id}>
                      <th scope="row">{x.activity}</th>
                      <td data-label="Role">{x.role || '—'}</td>
                      <td data-label="Years" className="mo-table-yrs">
                        {x.timeframe || '—'}
                      </td>
                      <td data-label="Notes" className="mo-table-notes">
                        {joined([x.description, x.contribution], ' ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    ),
  }

  let extraIndex = 0
  const navList = (list: typeof links) => (
    <ul>
      {list.map((l) => (
        <li key={l.id}>
          <a href={`#${l.id}`}>{l.label}</a>
        </li>
      ))}
    </ul>
  )

  return (
    <div ref={root} className="tpl-monarch" data-mode={mode}>
      {showBar && (
        <div className="mo-stick" data-show={stuck || undefined} aria-hidden={!stuck}>
          <div className="mo-stick-in">
            <a href="#mo-top" className="mo-stick-name" tabIndex={stuck ? 0 : -1}>
              {me.name}
            </a>
            <nav aria-label="Sections" className="mo-stick-nav">
              <ul>
                {links.map((l) => (
                  <li key={l.id}>
                    <a href={`#${l.id}`} tabIndex={stuck ? 0 : -1}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}

      <div className="mo-sheet">
        <header id="mo-top" ref={head} className="mo-head" data-edit="about">
          <nav className="mo-head-nav" aria-label="Sections, first half">
            {navList(links.slice(0, half))}
          </nav>
          <h1 className="mo-mast" style={{ ['--mast' as string]: `min(3.25rem, ${fitSize(longest.toUpperCase(), 30, 9, 0.72)})`, ['--mast-phone' as string]: `min(3.25rem, ${fitSize(longest.toUpperCase(), 84, 14, 0.72)})` } as CSSProperties}>
            {mast.map((l, i) => (
              <span key={i} className="mo-mast-line">
                {l}
              </span>
            ))}
          </h1>
          <nav className="mo-head-nav" aria-label="Sections, second half">
            {navList(links.slice(half))}
          </nav>
        </header>

        <nav className="mo-head-row" aria-label="Sections">
          {navList(links)}
        </nav>

        {(facts || me.location) && (
          <div className="mo-strip">
            <span className="mo-strip-rule" aria-hidden="true" />
            <p className="mo-strip-in">
              {me.level && <em className="mo-strip-em">{me.level}</em>}
              {me.school && <span>{me.school}</span>}
              {me.location && <span className="mo-strip-place">{me.location}</span>}
            </p>
            <span className="mo-strip-rule" aria-hidden="true" />
          </div>
        )}

        <section className="mo-lead" data-edit="about" data-list={latest.length > 0 || undefined} aria-label="Introduction">
          <Cover media={me.portrait} name={me.name} />
          <div className="mo-lead-text">
            {statement && <p className="mo-lead-title">{statement}</p>}
            {stand && <p className="mo-lead-stand">{stand}</p>}
            <p className="mo-byline">{me.name}</p>
            {mail && (
              <a className="mo-more" href={href(mail)}>
                Write to {words[0] ?? me.name} <Arrow />
              </a>
            )}
          </div>
          {latest.length > 0 && (
            <aside className="mo-lead-list" aria-label="Latest">
              <ul className="mo-list">
                {latest.map((s) => (
                  <li key={s.id} className="mo-item">
                    <a href={s.to}>
                      <span className="mo-item-title">{s.title}</span>
                      {s.stand && <span className="mo-stand">{s.stand}</span>}
                      <span className="mo-item-meta">{s.meta}</span>
                    </a>
                    {s.pic && <MediaFrame media={s.pic} className="mo-thumb" label="Picture" style={{ aspectRatio: '1' }} />}
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </section>

        {order.map((t) => {
          const x = extraOf(folio, t)
          return <Fragment key={t}>{x ? extra(x, extraIndex++) : tagged(blocks[t], t)}</Fragment>
        })}

        {!hasAny(folio) && (
          <section className="mo-sec">
            <div className="mo-wrap">
              <p className="mo-stand mo-empty">Projects, achievements and roles appear here as they are added.</p>
            </div>
          </section>
        )}

        <section id="mo-author" className="mo-sec mo-author" aria-labelledby="mo-h-author" data-edit="about">
          <div className="mo-wrap">
            <Label id="mo-h-author" title="About the author" />
            <div className="mo-author-in" data-facts={sheet.length > 0 || undefined}>
              <div className="mo-author-main" data-mo-in>
                <p className="mo-author-text">{me.intro.trim() || statement || me.name}</p>
                <p className="mo-author-sign">{me.name}</p>
              </div>
              {sheet.length > 0 && (
                <dl className="mo-facts">
                  {sheet.map(([k, v, to]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{to ? <a href={to}>{v}</a> : v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </section>
      </div>

      <footer className="mo-foot">
        <div className="mo-wrap mo-foot-in">
          <p className="mo-foot-mast" aria-hidden="true">
            {mast.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </p>
          <nav aria-label="Sections" className="mo-foot-nav">
            {navList(links)}
          </nav>
          <div className="mo-foot-me">
            {mail && <a href={href(mail)}>{mail}</a>}
            {facts && <p>{facts}</p>}
          </div>
        </div>
        <div className="mo-wrap mo-foot-bar">
          <p>
            © {new Date().getFullYear()} {me.name}
          </p>
          <p>Made with Folio</p>
        </div>
      </footer>
    </div>
  )
}
