import { Fragment, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import type { ExtraSection, Media, Project } from '../../folio/model'
import { extraInfo } from '../../folio/extras'
import { MediaFrame, ScrollTrigger, extraOf, firstSentence, gsap, hasAny, joined, pageOrder, pictures, prefersStill, tagged, useTemplateMotion, years, type TemplateProps } from '../kit'
import { ExtraBody, href } from '../extras'
import Handwrite from './Handwrite'
import InkPaper from './InkPaper'
import './maison.css'

/** Movable sections, in Maison's own order. The opening, the about page and the footer stay in place. */
const CORE = ['work', 'profile', 'notebook', 'skills']

/**
 * MAISON — the manuscript.
 * A young author's own website: a warm paper page set in a narrow, high-contrast serif with a
 * true italic for every personal note. The headline opens the page above a small fan of the
 * student's own pictures and their name in giant italic; achievements sit as margin notes
 * beside the introduction; the work reads as a table of contents whose rows open into
 * manuscript pages; roles run along a drawn timeline; interests darken one by one as they
 * are read; the page closes on an ink band. Nothing is invented: every word is the student's.
 */

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'F'
const yearOf = (s: string) => years(s)?.[1]

const Arrow = () => (
  <svg viewBox="0 0 16 10" aria-hidden="true" className="m-arrow">
    <path d="M0 5h14.5M10 1l4.5 4-4.5 4" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
)

/**
 * The headline types itself once, when the page first opens. Every character is laid out from
 * the start (transparent until typed), so the line breaks and balance never move. A thin caret
 * follows the last character and leaves shortly after. Screen readers get the whole headline.
 * When the text changes later (for example while editing), it simply appears in full.
 */
function TypeLine({ text, live }: { text: string; live: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const played = useRef(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const root = el.closest('.tpl-maison')
    const finish = () => {
      root?.setAttribute('data-typed', '')
      root?.dispatchEvent(new Event('m-typed'))
    }
    if (!live || played.current || prefersStill()) {
      el.querySelectorAll('[data-caret]').forEach((c) => c.removeAttribute('data-caret'))
      el.removeAttribute('data-typing')
      finish()
      return
    }
    const chars = [...el.querySelectorAll<HTMLElement>('.m-ch')]
    chars.forEach((c) => c.removeAttribute('data-on'))
    el.setAttribute('data-typing', '')
    let i = 0
    let timer = 0
    const step = () => {
      const c = chars[i]
      if (!c) {
        played.current = true
        timer = window.setTimeout(() => {
          el.removeAttribute('data-typing')
          chars.at(-1)?.removeAttribute('data-caret')
        }, 650)
        finish()
        return
      }
      chars[i - 1]?.removeAttribute('data-caret')
      c.setAttribute('data-on', '')
      c.setAttribute('data-caret', '')
      i++
      const ch = c.textContent ?? ''
      // a natural hand: slight unevenness, a breath after punctuation
      const wait = /[,;:]/.test(ch) ? 190 : /[.!?—]/.test(ch) ? 260 : ch === ' ' ? 55 : 30 + Math.random() * 28
      timer = window.setTimeout(step, wait)
    }
    timer = window.setTimeout(step, 400)
    return () => window.clearTimeout(timer)
  }, [text, live])
  return (
    <p ref={ref} className="m-statement" aria-label={text} style={{ ['--len' as string]: text.length } as CSSProperties}>
      {[...text].map((ch, i) => (
        <span key={i} className="m-ch" aria-hidden="true">
          {ch}
        </span>
      ))}
    </p>
  )
}

/** Skills as a writer's glossary: a headword, its area set like a part of speech, the use as its definition. */
function Glossary({ skills }: { skills: TemplateProps['folio']['skills'] }) {
  const groups = useMemo(() => {
    const m = new Map<string, typeof skills>()
    for (const s of skills) m.set(s.area.trim(), [...(m.get(s.area.trim()) ?? []), s])
    return [...m.entries()]
  }, [skills])
  const grouped = !(groups.length === 1 && groups[0]![0] === '')
  return (
    <div className="m-gloss" data-grouped={grouped || undefined}>
      {groups.map(([area, list]) => {
        const full = list.filter((s) => s.context.trim())
        const plain = list.filter((s) => !s.context.trim())
        return (
          <section key={area || 'skills'} className="m-gloss-group" aria-label={area || 'Skills'}>
            {grouped && (
              <h3 className="m-gloss-area">
                {area || 'Other skills'}
                <span className="m-gloss-n">{list.length}</span>
              </h3>
            )}
            <div className="m-gloss-body">
              {full.length > 0 && (
                <dl className="m-entries">
                  {full.map((s) => (
                    <div key={s.id} className="m-entry" data-entry={s.id} tabIndex={0}>
                      <dt>
                        <span className="m-headword">{s.name}</span>
                        {area && <em className="m-pos">{area.toLowerCase()}</em>}
                      </dt>
                      <dd className="m-def">{s.context}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {plain.length > 0 && (
                <ul className="m-also" aria-label={full.length ? 'Also' : undefined}>
                  {plain.map((s) => (
                    <li key={s.id} data-entry={s.id}>
                      {s.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/** Publications as a curated body of work: the first, as the student ordered them, featured; the rest cited. */
function Publications({ x }: { x: ExtraSection }) {
  const [lead, ...rest] = x.items
  if (!lead) return null
  const year = (d: string) => yearOf(d) ?? d.trim()
  return (
    <div className="m-pubs" data-rest={rest.length || undefined}>
      <article className="m-pub" data-entry={lead.id} data-pic={lead.media?.src ? true : undefined}>
        {lead.media?.src && (
          <div className="m-pub-cover m-pic">
            <MediaFrame media={lead.media} label="Cover" style={{ aspectRatio: '3 / 4' }} />
          </div>
        )}
        <div className="m-pub-text" data-m-in>
          {lead.date && <p className="m-pub-year">{year(lead.date)}</p>}
          <h3 className="m-pub-title">
            {lead.link ? (
              <a href={href(lead.link)} target="_blank" rel="noreferrer">
                {lead.title}
              </a>
            ) : (
              lead.title
            )}
          </h3>
          {lead.meta && (
            <p className="m-pub-in">
              in <em>{lead.meta}</em>
            </p>
          )}
          {lead.text && <p className="m-pub-stand">{lead.text}</p>}
          {lead.link && (
            <a className="m-more" href={href(lead.link)} target="_blank" rel="noreferrer">
              Read it <Arrow />
            </a>
          )}
        </div>
      </article>
      {rest.length > 0 && (
        <ol className="m-cites" start={2}>
          {rest.map((it, i) => (
            <li key={it.id} className="m-cite" data-entry={it.id}>
              <span className="m-cite-n" aria-hidden="true">
                {String(i + 2).padStart(2, '0')}
              </span>
              <p className="m-cite-text">
                {it.date && <span className="m-cite-year">{year(it.date)}.</span>}{' '}
                <cite className="m-cite-title">{it.title}</cite>
                {it.meta && <span className="m-cite-in">. {it.meta}.</span>}
                {it.text && <span className="m-cite-note"> {it.text}</span>}
              </p>
              {it.media?.src && <MediaFrame media={it.media} className="m-cite-pic" label="Cover" style={{ aspectRatio: '3 / 4' }} />}
              {it.link && (
                <a className="m-cite-link" href={href(it.link)} target="_blank" rel="noreferrer" aria-label={`Read ${it.title}`}>
                  Read <span aria-hidden="true">↗</span>
                </a>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/** The student's name across the full width, measured so any name fills exactly one line. */
function Wordmark({ name, className }: { name: string; className: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.fontSize = ''
      el.style.whiteSpace = ''
      const size = parseFloat(getComputedStyle(el).fontSize)
      if (el.scrollWidth <= el.clientWidth + 1) return
      const fitted = Math.floor(((size * el.clientWidth) / el.scrollWidth) * 0.985)
      const least = Math.min(30, Math.round(el.clientWidth * 0.09))
      if (fitted >= least) el.style.fontSize = `${fitted}px`
      else {
        el.style.whiteSpace = 'normal'
        el.style.fontSize = `${least}px`
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement ?? el)
    document.fonts?.ready.then(fit).catch(() => {})
    return () => ro.disconnect()
  }, [name])
  return (
    <p ref={ref} className={className} aria-hidden="true">
      {name}
    </p>
  )
}

/** A typeset cover for a project without a picture: its title and field, set like a book jacket. */
function TypeCover({ p }: { p: Project }) {
  return (
    <div className="m-cover" aria-hidden="true">
      <span className="m-cover-field">{p.category || 'Project'}</span>
      <span className="m-cover-title">{p.title}</span>
      <span className="m-cover-year">{yearOf(p.date) ?? p.date}</span>
    </div>
  )
}

/** One project, opened as a manuscript page: title, a quiet line of metadata, its cover, then the text. */
function Page({ p, side }: { p: Project; side: 'top' | 'left' | 'right' }) {
  const year = yearOf(p.date)
  return (
    <div className="m-page" data-side={side}>
      <div className="m-page-cover m-pic">{p.media?.src ? <MediaFrame media={p.media} label="Project picture" style={{ aspectRatio: side === 'top' ? '16 / 8' : '4 / 5' }} /> : <TypeCover p={p} />}</div>
      <div className="m-page-body">
        <p className="m-page-year" aria-hidden={!year || undefined}>
          {year ?? ''}
        </p>
        <div className="m-page-text">
          {p.description && <p className="m-read">{p.description}</p>}
          {p.supporting && <p className="m-outcome">{p.supporting}</p>}
          {p.technologies.length > 0 && (
            <p className="m-tools">
              <span className="m-small">Made with</span> {p.technologies.join(', ')}
            </p>
          )}
          {p.link && (
            <a className="m-more" href={href(p.link)} target="_blank" rel="noreferrer">
              Read the project <Arrow />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

/** The work: a table of contents whose rows open into manuscript pages. */
function Work({ projects, layout, full, fine }: { projects: Project[]; layout: string; full: boolean; fine: boolean }) {
  const all = layout === 'full'
  const [open, setOpen] = useState<string[]>(() => (all ? projects.map((p) => p.id) : projects.slice(0, 1).map((p) => p.id)))
  const [hover, setHover] = useState<number | null>(null)
  const float = useRef<HTMLDivElement>(null)
  const side = layout === 'left' || layout === 'right' ? layout : 'top'
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  const move = (e: PointerEvent) => {
    const f = float.current
    if (!f) return
    const r = f.parentElement!.getBoundingClientRect()
    f.style.transform = `translate(${e.clientX - r.left + 64}px, ${e.clientY - r.top - 150}px)`
  }
  return (
    <div className="m-toc" onPointerMove={full && fine ? move : undefined} onPointerLeave={() => setHover(null)}>
      {full && fine && (
        <div ref={float} className="m-float" data-show={hover !== null && projects[hover]?.media?.src && !open.includes(projects[hover]!.id) ? true : undefined} aria-hidden="true">
          {projects.map((p, i) => p.media?.src && <MediaFrame key={p.id} media={p.media} className="m-float-pic" label="Picture" style={{ aspectRatio: '4 / 5', opacity: hover === i ? 1 : 0 }} />)}
        </div>
      )}
      <ol className="m-rows">
        {projects.map((p, i) => {
          const on = open.includes(p.id)
          const meta = joined([p.category, p.date], ' — ')
          return (
            <li key={p.id} className="m-row" data-entry={p.id} data-open={on || undefined} onPointerEnter={() => setHover(i)}>
              <h3 className="m-row-h">
                <button type="button" className="m-row-btn" aria-expanded={on} aria-controls={`m-page-${p.id}`} tabIndex={full ? 0 : -1} onClick={() => toggle(p.id)}>
                  <span className="m-row-n" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="m-row-title">{p.title}</span>
                  <span className="m-row-side">
                    {meta && <span className="m-row-meta">{meta}</span>}
                    {!on && p.description && <span className="m-row-lede">{firstSentence(p.description)}</span>}
                  </span>
                  <span className="m-row-mark" aria-hidden="true" />
                </button>
              </h3>
              {!fine && p.media?.src && !on && <MediaFrame media={p.media} className="m-row-thumb" label="Project picture" style={{ aspectRatio: '16 / 9' }} />}
              <div id={`m-page-${p.id}`} className="m-row-page" hidden={!on}>
                <Page p={p} side={side} />
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

interface Role {
  id: string
  kind: string
  when: string
  role: string
  org: string
  text: string
  now: boolean
  end: number
}

export default function Maison({ folio, mode, settings }: TemplateProps) {
  const root = useRef<HTMLDivElement>(null)
  const { identity: me } = folio
  const full = mode === 'full'
  const [still] = useState(() => typeof window !== 'undefined' && prefersStill())
  const [fine] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches)
  const layout = settings?.projects && ['full', 'left', 'right'].includes(settings.projects) ? settings.projects : 'auto'
  const showBar = settings?.nav !== false

  const contact = folio.extras.find((x) => x.type === 'contact' && !x.hidden)
  const mail = contact?.items.map((i) => i.link.trim()).find((l) => /@/.test(l)) ?? ''

  const fan = [me.portrait?.src ? me.portrait : null, ...pictures(folio)].filter((m): m is Media => Boolean(m?.src)).slice(0, 3)
  const statement = me.headline.trim() || firstSentence(me.intro)
  const facts = joined([me.level, me.school, me.location], ' · ')

  const roles: Role[] = [
    ...folio.experiences.map((e) => ({ id: e.id, kind: 'Experience', when: e.timeframe, role: e.role, org: e.organisation, text: joined([e.description, e.contribution], ' ') })),
    ...folio.leadership.map((l) => ({ id: l.id, kind: 'Leadership', when: l.timeframe, role: l.role, org: l.organisation, text: joined([l.description, l.contribution], ' ') })),
  ]
    .map((r) => ({ ...r, now: /present|now|current/i.test(r.when), end: yearOf(r.when) ?? 0 }))
    .sort((a, b) => Number(b.now) - Number(a.now) || b.end - a.end)
  const rolesTitle = folio.experiences.length && folio.leadership.length ? 'Experience and leadership' : folio.leadership.length ? 'Leadership' : 'Experience'
  const honours = useMemo(() => [...folio.achievements].sort((a, b) => (yearOf(b.date) ?? 0) - (yearOf(a.date) ?? 0)), [folio])
  const notebook = folio.interests.length + folio.extracurriculars.length > 0
  const notebookTitle = folio.interests.length ? 'What I care about' : 'Activities'
  const notePics = folio.interests.filter((i) => i.media?.src)
  const [active, setActive] = useState(0)

  const present: Record<string, boolean> = { work: folio.projects.length > 0, profile: roles.length > 0, notebook, skills: folio.skills.length > 0 }
  const order = pageOrder(CORE, folio, settings?.order).filter((t) => (extraOf(folio, t) ? true : present[t]))
  const LABEL: Record<string, string> = { work: 'Work', profile: folio.leadership.length && !folio.experiences.length ? 'Leadership' : 'Experience', notebook: folio.interests.length ? 'Interests' : 'Activities', skills: 'Skills' }
  const links = [
    { id: 'm-about', label: 'About' },
    ...order.map((t) => {
      const x = extraOf(folio, t)
      return x ? { id: `m-x-${x.id}`, label: x.title } : { id: `m-${t}`, label: LABEL[t]! }
    }),
  ]

  useTemplateMotion(root, mode, (q) => {
    const once = (trigger: Element, start = 'top 86%') => ({ trigger, start, once: true })
    const out = 'expo.out'
    // Opening, in order: the headline types; then the facts arrive and the pictures rise from a
    // stack and fan out; when they settle, the name below may be written in.
    const host = root.current!
    const fanItems = q('.m-fan-item')
    const facts = q('.m-facts')
    gsap.set([...fanItems, ...facts], { opacity: 0 })
    const collage = () => {
      if (host.hasAttribute('data-collage')) return
      host.setAttribute('data-collage', '')
      host.dispatchEvent(new Event('m-collage'))
    }
    const reveal = () => {
      gsap.to(facts, { opacity: 1, duration: 0.8, ease: 'power2.out' })
      if (!fanItems.length) return collage()
      const mid = (fanItems.length - 1) / 2
      gsap.fromTo(
        fanItems,
        { opacity: 0, yPercent: 22, xPercent: (i: number) => (mid - i) * 62, rotation: (i: number) => (mid - i) * 7 },
        { opacity: 1, yPercent: 0, xPercent: 0, rotation: 0, duration: 1.4, ease: 'expo.out', stagger: 0.09, delay: 0.1, onComplete: collage },
      )
    }
    if (host.hasAttribute('data-typed')) reveal()
    else host.addEventListener('m-typed', reveal, { once: true })
    // the drifting pictures rest whenever the opening is out of view
    q('.m-fan').forEach((fan) => ScrollTrigger.create({ trigger: fan, start: 'top bottom', end: 'bottom top', onToggle: (st) => fan.toggleAttribute('data-off', !st.isActive) }))
    // Skills: the glossary entries arrive one after another; Publications: the featured piece, then its citations ruled in.
    q('.m-gloss-group').forEach((grp) => gsap.from(grp.querySelectorAll('.m-entry, .m-also li, .m-gloss-area'), { y: 16, opacity: 0, duration: 0.8, ease: out, stagger: 0.06, scrollTrigger: once(grp, 'top 82%') }))
    q('.m-cite').forEach((c, i) => gsap.from(c, { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0, duration: 0.9, delay: i * 0.05, ease: 'expo.out', scrollTrigger: once(c, 'top 92%') }))
    // Headings rise out of a mask; pictures open from the top edge.
    q('.m-h2').forEach((h) => gsap.from(h, { yPercent: 70, clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: out, scrollTrigger: once(h) }))
    q('.m-sec .m-pic').forEach((p) => gsap.from(p, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.2, ease: 'expo.inOut', scrollTrigger: once(p, 'top 88%') }))
    q('[data-m-in]').forEach((el) => gsap.from(el, { y: 20, opacity: 0, duration: 0.9, ease: out, scrollTrigger: once(el) }))
    gsap.from(q('.m-row'), { y: 18, opacity: 0, duration: 0.8, ease: out, stagger: 0.07, scrollTrigger: once(q('.m-rows')[0] ?? document.body) })
    // The timeline draws itself as it is read; each role lights as the line reaches it.
    const rail = q('.m-rail')[0]
    if (rail) gsap.fromTo(rail, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.m-line', start: 'top 72%', end: 'bottom 60%', scrub: true } })
    q('.m-stop').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 72%', onEnter: () => s.setAttribute('data-lit', ''), onLeaveBack: () => s.removeAttribute('data-lit') }))
    // Interests darken one at a time as they are read, and the picture beside them follows.
    const items = q('.m-care-item')
    if (items.length) {
      root.current?.setAttribute('data-reading', '')
      items.forEach((it, i) =>
        ScrollTrigger.create({
          trigger: it,
          start: 'top 62%',
          end: 'bottom 62%',
          onToggle: (st) => {
            it.toggleAttribute('data-on', st.isActive)
            if (st.isActive) setActive(i)
          },
        }),
      )
    }
    q('.m-foot .m-name').forEach((n) => gsap.from(n, { yPercent: 40, opacity: 0, duration: 1.4, ease: out, scrollTrigger: once(n, 'top 99%') }))
  })

  const head = (id: string, title: string, note?: string) => (
    <header className="m-head">
      <h2 id={id} className="m-h2">
        {title}
      </h2>
      {note && <p className="m-head-note">{note}</p>}
    </header>
  )

  const contactBlock = (x: ExtraSection) => {
    const paragraphs = x.text.split(/\n+/).map((p) => p.trim()).filter(Boolean)
    const email = x.items.find((i) => /@/.test(i.link))
    return (
      <div className="m-contact">
        {paragraphs.map((p, i) => (
          <p key={i} className="m-contact-lede" data-m-in>
            {p}
          </p>
        ))}
        {email && (
          <a className="m-contact-mail" href={href(email.link)} data-entry={email.id}>
            {email.link.trim()}
          </a>
        )}
        {x.items.filter((i) => i !== email).length > 0 && (
          <ul className="m-contact-links">
            {x.items
              .filter((i) => i !== email)
              .map((i) => (
                <li key={i.id} data-entry={i.id}>
                  {i.link ? (
                    <a href={href(i.link)} target="_blank" rel="noreferrer">
                      {i.title || i.link}
                    </a>
                  ) : (
                    <span>{i.title}</span>
                  )}
                  {i.text && <span className="m-small">{i.text}</span>}
                </li>
              ))}
          </ul>
        )}
      </div>
    )
  }

  const extra = (x: ExtraSection) => (
    <section id={`m-x-${x.id}`} className="m-sec m-xsec" data-kind={extraInfo(x.type).kind} data-type={x.type} data-section={`x:${x.id}`} aria-labelledby={`m-xh-${x.id}`}>
      <div className="m-wrap">
        {head(`m-xh-${x.id}`, x.type === 'testimonials' ? 'In other words' : x.title, x.type === 'testimonials' && x.title !== 'In other words' ? x.title : undefined)}
        {x.type === 'contact' ? (
          contactBlock(x)
        ) : x.type === 'publications' ? (
          <Publications x={x} />
        ) : (
          <div data-m-in>
            <ExtraBody section={x} template="maison" />
          </div>
        )}
      </div>
    </section>
  )

  const blocks: Record<string, ReactNode> = {
    work: folio.projects.length > 0 && (
      <section id="m-work" className="m-sec m-work" aria-labelledby="m-h-work">
        <div className="m-wrap">
          {head('m-h-work', 'Selected work', folio.projects.length > 1 ? 'Open any piece to read it in full.' : undefined)}
          <Work projects={folio.projects} layout={layout} full={full} fine={fine} />
        </div>
      </section>
    ),
    profile: roles.length > 0 && (
      <section id="m-profile" className="m-sec" aria-labelledby="m-h-profile">
        <div className="m-wrap">
          {head('m-h-profile', rolesTitle)}
          <div className="m-line">
            <span className="m-rail" aria-hidden="true" />
            <ol>
              {roles.map((r, i) => (
                <li key={r.id} className="m-stop" data-entry={r.id} data-now={(i === 0 && r.now) || undefined}>
                  <div className="m-stop-when">
                    <p className="m-stop-time">{r.when || '—'}</p>
                    <p className="m-small">{r.kind}</p>
                  </div>
                  <span className="m-dot" aria-hidden="true" />
                  <div className="m-stop-body" data-m-in>
                    <h3 className="m-stop-role">{r.role}</h3>
                    {r.org && <p className="m-stop-org">{r.org}</p>}
                    {r.text && <p className="m-text">{r.text}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    ),
    notebook: notebook && (
      <section id="m-notebook" className="m-sec" aria-labelledby="m-h-notebook">
        <div className="m-wrap">
          {head('m-h-notebook', notebookTitle)}
          {folio.interests.length > 0 && (
            <div className="m-care" data-pics={notePics.length > 0 || undefined}>
              <ol className="m-care-list">
                {folio.interests.map((it) => (
                  <li key={it.id} className="m-care-item" data-entry={it.id}>
                    <h3 className="m-care-t">{it.name}</h3>
                    {it.description && <p className="m-care-d">{it.description}</p>}
                    {it.media?.src && <MediaFrame media={it.media} className="m-care-inline" label="Picture" style={{ aspectRatio: '4 / 3' }} />}
                  </li>
                ))}
              </ol>
              {notePics.length > 0 && (
                <div className="m-care-fig" aria-hidden="true">
                  {folio.interests.map(
                    (it, i) =>
                      it.media?.src && <MediaFrame key={it.id} media={it.media} className="m-care-pic" label="Picture" style={{ aspectRatio: '4 / 5', opacity: (folio.interests[active]?.media?.src ? active : folio.interests.findIndex((x) => x.media?.src)) === i ? 1 : 0 }} />,
                  )}
                </div>
              )}
            </div>
          )}
          {folio.extracurriculars.length > 0 && (
            <div className="m-acts" data-alone={folio.interests.length === 0 || undefined}>
              {folio.interests.length > 0 && <h3 className="m-acts-h">Activities</h3>}
              <ul>
                {folio.extracurriculars.map((x) => (
                  <li key={x.id} data-entry={x.id} data-m-in>
                    <p className="m-acts-name">{x.activity}</p>
                    <p className="m-small">{joined([x.role, x.timeframe], ' · ')}</p>
                    {joined([x.description, x.contribution], ' ') && <p className="m-text">{joined([x.description, x.contribution], ' ')}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    ),
    skills: folio.skills.length > 0 && (
      <section id="m-skills" className="m-sec m-skills" aria-labelledby="m-h-skills">
        <div className="m-wrap">
          {head('m-h-skills', 'Skills')}
          <Glossary skills={folio.skills} />
        </div>
      </section>
    ),
  }

  return (
    <div ref={root} className="tpl-maison" data-mode={mode}>
      {showBar && (
        <header className="m-bar">
          <div className="m-wrap m-bar-in">
            <a href="#m-top" className="m-bar-name">
              {me.name}
            </a>
            <nav aria-label="Sections" className="m-bar-nav">
              <ul>
                {links.map((l) => (
                  <li key={l.id}>
                    <a href={`#${l.id}`}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            {mail ? (
              <a className="m-bar-mail" href={href(mail)}>
                Write to me <Arrow />
              </a>
            ) : (
              <span />
            )}
          </div>
        </header>
      )}

      <section id="m-top" className="m-open" data-edit="about" aria-labelledby="m-name">
        <InkPaper live={full && !still} protect=".m-statement, .m-facts, .m-fan, .m-hw" />
        <div className="m-wrap m-open-in">
          {statement && <TypeLine text={statement} live={full} />}
          {facts && <p className="m-facts">{facts}</p>}
        </div>
        {fan.length > 0 && (
          <div className="m-fan" data-count={fan.length} aria-hidden="true">
            {fan.map((m, i) => (
              <div key={i} className="m-fan-item" style={{ ['--i' as string]: i - (fan.length - 1) / 2 } as CSSProperties}>
                <div className="m-fan-pose">
                <div className="m-fan-float" style={{ ['--dur' as string]: `${[11, 13.5, 9.5][i]}s`, ['--dy' as string]: `${[-7, 6, -5][i]}px`, ['--dr' as string]: `${[0.6, -0.5, 0.7][i]}deg`, ['--delay' as string]: `${[-2, -6, -4][i]}s` } as CSSProperties}>
                  <MediaFrame media={m} label="Picture" priority={i === 0} style={{ aspectRatio: '3 / 4' }} />
                </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="m-wrap">
          <h1 id="m-name" className="m-sr">
            {me.name}
          </h1>
          <Handwrite name={me.name} live={full && !still}>
            <Wordmark name={me.name} className="m-name" />
          </Handwrite>
        </div>
      </section>

      <section id="m-about" className="m-sec m-about" aria-labelledby="m-h-about" data-edit="about">
        <div className="m-wrap m-about-in" data-notes={honours.length > 0 || undefined}>
          <div className="m-about-who">
            {me.portrait?.src ? (
              <MediaFrame media={me.portrait} className="m-portrait m-pic" label="Portrait" style={{ aspectRatio: '4 / 5' }} />
            ) : (
              <div className="m-initial" role="img" aria-label={`${me.name}, no photo added`}>
                <span aria-hidden="true">{initials(me.name)}</span>
              </div>
            )}
          </div>
          <div className="m-about-text">
            <h2 id="m-h-about" className="m-small">
              About {me.name.split(/\s+/)[0]}
            </h2>
            <p className="m-intro" data-m-in>
              {me.intro.trim() || statement}
            </p>
            {me.headline && me.intro.trim() && <p className="m-sign">{me.name}</p>}
          </div>
          {honours.length > 0 && (
            <aside className="m-notes" aria-labelledby="m-h-ach">
              <h2 id="m-h-ach" className="m-small">
                Achievements
              </h2>
              <ol>
                {honours.map((a) => (
                  <li key={a.id} data-entry={a.id} data-m-in>
                    {a.date && <p className="m-note-year">{yearOf(a.date) ?? a.date}</p>}
                    <p className="m-note-title">
                      {a.link ? (
                        <a href={href(a.link)} target="_blank" rel="noreferrer">
                          {a.title}
                        </a>
                      ) : (
                        a.title
                      )}
                    </p>
                    {a.organisation && <p className="m-small">{a.organisation}</p>}
                    {a.description && <p className="m-note-desc">{a.description}</p>}
                  </li>
                ))}
              </ol>
            </aside>
          )}
        </div>
      </section>

      {order.map((t) => {
        const x = extraOf(folio, t)
        return <Fragment key={t}>{x ? extra(x) : tagged(blocks[t], t)}</Fragment>
      })}

      {!hasAny(folio) && (
        <section className="m-sec">
          <div className="m-wrap">
            <p className="m-text m-empty">Writing, projects and everything else appear here as they are added.</p>
          </div>
        </section>
      )}

      <footer className="m-foot">
        <div className="m-wrap">
          <div className="m-foot-top">
            <nav aria-label="Sections, again" className="m-foot-nav">
              <ul>
                {links.map((l) => (
                  <li key={l.id}>
                    <a href={`#${l.id}`}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="m-foot-me">
              {mail && <a href={href(mail)}>{mail}</a>}
              {facts && <p>{facts}</p>}
            </div>
          </div>
          <Wordmark name={me.name} className="m-name m-name-foot" />
          <div className="m-foot-bar">
            <p>
              © {new Date().getFullYear()} {me.name}
            </p>
            <p>Made with Folio</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
