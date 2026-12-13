import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { ExtraSection, Media, Project } from '../../folio/model'
import { extraInfo } from '../../folio/extras'
import { MediaFrame, ScrollTrigger, extraOf, fitSize, gsap, hasAny, joined, pageOrder, tagged, useTemplateMotion, years, type TemplateProps } from '../kit'
import { ExtraBody, href } from '../extras'
import './linen.css'

/** Movable sections, in Linen's own order. The opening, the about statement and the footer stay in place. */
const CORE = ['projects', 'achievements', 'skills', 'roles', 'interests']

/**
 * LINEN — the studio sheet.
 * A warm off-white sheet with grain, crossed by dashed column guides that everything sits on.
 * Wide Syne capitals for display, Inter for reading. The student's name runs the full width,
 * their introduction fills in as it is read, the work sits in large tiles, recognition on one
 * black band, skills as numbered rows, the path as a timeline along a guide line, interests one
 * at a time. Sections end on split action bars marked with a dotted arrow.
 */

const pad2 = (n: number) => String(n).padStart(2, '0')
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'F'
const yearOf = (s: string) => years(s)?.[1] ?? 0

/** Linen's mark: a chevron drawn from five small squares. */
const Dots = ({ back = false }: { back?: boolean }) => (
  <svg className="l-dots" viewBox="0 0 9 15" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}>
    {[
      [0, 0],
      [3, 3],
      [6, 6],
      [3, 9],
      [0, 12],
    ].map(([x, y], i) => (
      <rect key={i} x={x} y={y} width="3" height="3" style={{ ['--i' as string]: i }} />
    ))}
  </svg>
)

/** The student's name across the full width, measured and fitted so any name fills one line. */
function Word({ name, foot = false }: { name: string; foot?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.fontSize = ''
      el.style.whiteSpace = ''
      const size = parseFloat(getComputedStyle(el).fontSize)
      if (el.scrollWidth <= el.clientWidth) return
      const fitted = Math.floor(((size * el.clientWidth) / el.scrollWidth) * 0.99)
      // A very long name on a narrow screen breaks onto two lines rather than shrinking away.
      const least = Math.min(28, Math.round(el.clientWidth * 0.075))
      if (fitted >= least) el.style.fontSize = `${fitted}px`
      else {
        el.style.whiteSpace = 'normal'
        el.style.fontSize = `${least}px`
        if (el.scrollWidth > el.clientWidth) el.style.fontSize = `${Math.floor(((least * el.clientWidth) / el.scrollWidth) * 0.99)}px`
      }
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement ?? el)
    document.fonts?.ready.then(fit).catch(() => {})
    return () => ro.disconnect()
  }, [name])
  return (
    <p ref={ref} className={foot ? 'l-word l-word-foot' : 'l-word'} aria-hidden="true">
      {name}
    </p>
  )
}

/** Words wrapped once, so the statement can fill in as it is read. */
const Words = ({ text }: { text: string }) => (
  <>
    {text
      .split(/\s+/)
      .filter(Boolean)
      .map((w, i) => (
        <Fragment key={i}>
          <span className="l-w">{w}</span>{' '}
        </Fragment>
      ))}
  </>
)

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=<>/'
const decoding = new WeakMap<HTMLElement, number>()

/**
 * Runs a text through random glyphs and resolves it left to right, the glitch Linen uses for
 * headings, titles and years. It edits the existing text node so React's own node stays intact.
 */
function decode(el: HTMLElement | null, ms: number, glyphs = GLYPHS) {
  const node = el?.firstChild
  if (!el || !node || node.nodeType !== Node.TEXT_NODE) return
  const final = el.dataset.text ?? node.nodeValue ?? ''
  el.dataset.text = final
  cancelAnimationFrame(decoding.get(el) ?? 0)
  const start = performance.now()
  const tick = (now: number) => {
    const p = Math.max(0, Math.min(1, (now - start) / ms))
    const shown = Math.floor(p * final.length)
    node.nodeValue = p < 1 ? [...final].map((c, i) => (i < shown || c === ' ' ? c : glyphs[Math.floor(Math.random() * glyphs.length)])).join('') : final
    if (p < 1) decoding.set(el, requestAnimationFrame(tick))
    else delete el.dataset.text
  }
  decoding.set(el, requestAnimationFrame(tick))
}

/**
 * Covers a picture with paper-coloured pixels that clear from the top left when it scrolls into
 * view, with a thin edge of ink pixels running ahead of the clearing. Returns its own cleanup.
 */
function pixelate(el: HTMLElement): () => void {
  const CELL = 22
  const cv = document.createElement('canvas')
  cv.className = 'l-px'
  cv.setAttribute('aria-hidden', 'true')
  el.appendChild(cv)
  const g = cv.getContext('2d')
  const css = getComputedStyle(el)
  const paper = css.getPropertyValue('--paper').trim() || '#f5f5f2'
  const ink = css.getPropertyValue('--ink').trim() || '#050505'
  let cells: { x: number; y: number; o: number }[] = []
  let progress = 0
  let raf = 0
  const draw = () => {
    if (!g) return
    g.clearRect(0, 0, cv.width, cv.height)
    const cleared = Math.floor(progress * cells.length)
    const edge = Math.max(1, Math.round(cells.length * 0.05))
    for (let i = cleared; i < cells.length; i++) {
      const c = cells[i]!
      g.fillStyle = i < cleared + edge && progress > 0 ? ink : paper
      g.globalAlpha = i < cleared + edge && progress > 0 ? 0.85 : 1
      g.fillRect(c.x * CELL, c.y * CELL, CELL + 0.5, CELL + 0.5)
    }
    g.globalAlpha = 1
  }
  const layout = () => {
    const w = el.clientWidth
    const h = el.clientHeight
    if (!w || !h || !g) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = Math.ceil(w * dpr)
    cv.height = Math.ceil(h * dpr)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const cols = Math.ceil(w / CELL)
    const rows = Math.ceil(h / CELL)
    cells = []
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ x, y, o: ((x / cols + y / rows) / 2) * 0.6 + Math.random() * 0.4 })
    cells.sort((a, b) => a.o - b.o)
    draw()
  }
  layout()
  const ro = new ResizeObserver(layout)
  ro.observe(el)
  const st = ScrollTrigger.create({
    trigger: el,
    start: 'top 82%',
    once: true,
    onEnter: () => {
      const t0 = performance.now()
      const run = (now: number) => {
        const p = Math.max(0, Math.min(1, (now - t0) / 800))
        progress = 1 - Math.pow(1 - p, 3)
        draw()
        if (p < 1) raf = requestAnimationFrame(run)
        else cv.remove()
      }
      raf = requestAnimationFrame(run)
    },
  })
  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    st.kill()
    cv.remove()
  }
}

/** A live 3 × 3 pixel mark that twinkles quietly, beside the student's school and year. */
const Pixels = () => (
  <span className="l-pixels" aria-hidden="true">
    {Array.from({ length: 9 }, (_, i) => (
      <i key={i} style={{ ['--d' as string]: `${[0, 5, 2, 7, 4, 1, 6, 3, 8][i]! * 0.22}s` }} />
    ))}
  </span>
)

/** A split action bar: a quiet prompt on the left, the action on the right. */
function Bar({ prompt, action, to, external = false }: { prompt?: string; action: string; to: string; external?: boolean }) {
  return (
    <div className="l-bar" data-half={prompt ? undefined : true}>
      {prompt && <p className="l-bar-prompt">{prompt}</p>}
      <a className="l-bar-act" href={to} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        <span>{action}</span>
        <Dots />
      </a>
    </div>
  )
}

/** The section frame: a numbered label, a wide capital heading and one grey line. */
function Head({ id, n, label, title, sub, dark = false }: { id: string; n: string; label: string; title: string; sub?: string; dark?: boolean }) {
  return (
    <header className="l-head" data-dark={dark || undefined}>
      <p className="l-eyebrow">
        <span className="l-slash">//</span> <span className="l-eyebrow-n">{n}</span> {label}
      </p>
      <h2 id={id} className="l-h2" aria-label={title} style={{ ['--fit' as string]: fitSize(title.split(/\s+/).reduce((a, w) => (w.length > a.length ? w : a), '').toUpperCase(), 92, 20, 1.1) } as CSSProperties}>
        <span className="l-decode" aria-hidden="true">
          {title}
        </span>
      </h2>
      {sub && <p className="l-sub">{sub}</p>}
    </header>
  )
}

function Portrait({ media, name }: { media: Media | null; name: string }) {
  return media?.src ? (
    <MediaFrame media={media} className="l-portrait" label="Portrait" priority style={{ aspectRatio: '1' }} />
  ) : (
    <div className="l-portrait l-portrait-none" role="img" aria-label={`${name}, no photo added`}>
      <span aria-hidden="true">{initials(name)}</span>
    </div>
  )
}

function Tile({ p, i, wide }: { p: Project; i: number; wide: boolean }) {
  const pic = Boolean(p.media?.src)
  const meta = joined([p.category, p.date], ' · ')
  return (
    <article className="l-tile" data-entry={p.id} data-wide={wide || undefined} aria-labelledby={`l-p-${p.id}`}>
      {pic ? (
        <div className="l-tile-pic" data-px>
          <MediaFrame media={p.media} label="Project picture" style={{ aspectRatio: wide ? '21 / 9' : '6 / 5' }} />
        </div>
      ) : (
        <div className="l-tile-pic l-tile-type" aria-hidden="true" data-wide={wide || undefined} data-px>
          <span className="l-tile-n">{pad2(i + 1)}</span>
          <span className="l-tile-word">{p.category || p.title}</span>
        </div>
      )}
      <div className="l-tile-text l-rise">
        <h3 id={`l-p-${p.id}`} className="l-tile-title" aria-label={p.title}>
          {p.link ? (
            <a href={href(p.link)} target="_blank" rel="noreferrer">
              <span className="l-decode" aria-hidden="true">
                {p.title}
              </span>
              <Dots />
            </a>
          ) : (
            <span className="l-decode" aria-hidden="true">
              {p.title}
            </span>
          )}
        </h3>
        {meta && <p className="l-tile-meta">{meta}</p>}
        {p.description && <p className="l-text">{p.description}</p>}
        {p.supporting && <p className="l-outcome">{p.supporting}</p>}
        {p.technologies.length > 0 && <p className="l-tools">{p.technologies.join(' / ')}</p>}
      </div>
    </article>
  )
}

/** Skills as numbered rows; a row opens to show where each skill is used. */
function Rows({ rows, interactive }: { rows: { key: string; title: string; line: string; detail: { id: string; name: string; context: string }[]; ids: string[] }[]; interactive: boolean }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <ol className="l-rows">
      {rows.map((r, i) => {
        const more = r.detail.some((d) => d.context)
        const on = open === r.key
        return (
          <li key={r.key} className="l-row l-rise" data-open={on || undefined} {...(r.ids.length === 1 ? { 'data-entry': r.ids[0] } : {})}>
            <span className="l-row-n" aria-hidden="true">
              {i + 1}
            </span>
            <div className="l-row-main">
              <h3 className="l-row-title">
                {more ? (
                  <button type="button" aria-expanded={on} aria-controls={`l-r-${i}`} tabIndex={interactive ? 0 : -1} onClick={() => setOpen(on ? null : r.key)}>
                    <span>{r.title}</span>
                    <span className="l-chev" aria-hidden="true">
                      <Dots />
                    </span>
                  </button>
                ) : (
                  r.title
                )}
              </h3>
              {r.line && <p className="l-row-line">{r.line}</p>}
              {more && (
                <ul id={`l-r-${i}`} className="l-row-more" hidden={!on}>
                  {r.detail.map((d) => (
                    <li key={d.id} {...(r.ids.length > 1 ? { 'data-entry': d.id } : {})}>
                      <span className="l-row-skill">{d.name}</span>
                      {d.context && <span className="l-text">{d.context}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {!more && r.ids.length > 1 && (
                <ul className="l-sr">
                  {r.detail.map((d) => (
                    <li key={d.id} data-entry={d.id}>
                      {d.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Interests one at a time, with a counter and dotted arrows. */
function Interests({ items, interactive }: { items: TemplateProps['folio']['interests']; interactive: boolean }) {
  const [at, setAt] = useState(0)
  const n = items.length
  const go = (d: number) => setAt((v) => (v + d + n) % n)
  return (
    <div className="l-slides l-rise" role="group" aria-roledescription="carousel" aria-label="Interests">
      <ul className="l-slides-list">
        {items.map((it, i) => (
          <li key={it.id} className="l-slide" data-entry={it.id} data-pic={it.media?.src ? true : undefined} hidden={i !== at} aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}>
            <div className="l-slide-text">
              <h3 className="l-slide-title">{it.name}</h3>
              {it.description && <p className="l-slide-desc">{it.description}</p>}
            </div>
            {it.media?.src ? (
              <MediaFrame media={it.media} className="l-slide-pic" label="Picture" style={{ aspectRatio: '4 / 5' }} />
            ) : (
              <div className="l-slide-pic l-slide-none" aria-hidden="true">
                <span>{pad2(i + 1)}</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      {n > 1 && (
        <div className="l-slides-nav">
          <p className="l-count" aria-live="polite">
            <span>{pad2(at + 1)}</span> / {pad2(n)}
          </p>
          <div className="l-arrows">
            <button type="button" aria-label="Previous interest" tabIndex={interactive ? 0 : -1} onClick={() => go(-1)}>
              <Dots back />
            </button>
            <button type="button" aria-label="Next interest" tabIndex={interactive ? 0 : -1} onClick={() => go(1)}>
              <Dots />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface Step {
  id: string
  kind: string
  when: string
  role: string
  org: string
  text: string
  now: boolean
  end: number
}

export default function Linen({ folio, mode, settings }: TemplateProps) {
  const root = useRef<HTMLDivElement>(null)
  const { identity: me } = folio
  const full = mode === 'full'
  const layout = settings?.projects === 'grid' || settings?.projects === 'list' ? settings.projects : 'auto'
  const showTop = settings?.nav !== false
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const contact = folio.extras.find((x) => x.type === 'contact' && !x.hidden)
  const mail = contact?.items.map((i) => i.link.trim()).find((l) => /@/.test(l)) ?? ''
  const contactHref = contact ? `#l-x-${contact.id}` : ''

  const path: Step[] = [
    ...folio.experiences.map((e) => ({ id: e.id, kind: 'Experience', when: e.timeframe, role: e.role, org: e.organisation, text: joined([e.description, e.contribution], ' ') })),
    ...folio.leadership.map((l) => ({ id: l.id, kind: 'Leadership', when: l.timeframe, role: l.role, org: l.organisation, text: joined([l.description, l.contribution], ' ') })),
    ...folio.extracurriculars.map((x) => ({ id: x.id, kind: 'Activity', when: x.timeframe, role: x.activity, org: x.role, text: joined([x.description, x.contribution], ' ') })),
  ]
    .map((s) => ({ ...s, now: /present|now|current/i.test(s.when), end: yearOf(s.when) }))
    .sort((a, b) => Number(b.now) - Number(a.now) || b.end - a.end)
  const kinds = [folio.experiences.length > 0 && 'Experience', folio.leadership.length > 0 && 'Leadership', folio.extracurriculars.length > 0 && 'Activities'].filter(Boolean) as string[]
  const pathTitle = kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}` : (kinds[0] ?? '')

  const honours = [...folio.achievements].sort((a, b) => yearOf(b.date) - yearOf(a.date))
  const latestPics = [...folio.projects]
    .filter((p) => p.media?.src)
    .sort((a, b) => yearOf(b.date) - yearOf(a.date))
    .slice(0, 2)

  const skillRows = useMemo(() => {
    const m = new Map<string, typeof folio.skills>()
    for (const s of folio.skills) m.set(s.area.trim(), [...(m.get(s.area.trim()) ?? []), s])
    // Ungrouped skills read better one per row, with their own context as the line beneath.
    if (m.size === 1 && (folio.skills.length > 1 || [...m.keys()][0] === ''))
      return folio.skills.map((s) => ({ key: s.id, title: s.name, line: s.context, detail: [], ids: [s.id] }))
    return [...m.entries()].map(([area, list]) => ({
      key: area || 'skills',
      title: area || 'Skills',
      line: list.map((s) => s.name).join(', '),
      detail: list.map((s) => ({ id: s.id, name: s.name, context: s.context })),
      ids: list.map((s) => s.id),
    }))
  }, [folio.skills])

  const counts = [
    { n: folio.projects.length, one: 'Project', many: 'Projects' },
    { n: folio.achievements.length, one: 'Achievement', many: 'Achievements' },
    { n: path.length, one: 'Role or activity', many: 'Roles and activities' },
    { n: folio.skills.length, one: 'Skill', many: 'Skills' },
  ].filter((c) => c.n > 0)

  const present: Record<string, boolean> = { projects: folio.projects.length > 0, achievements: honours.length > 0, skills: folio.skills.length > 0, roles: path.length > 0, interests: folio.interests.length > 0 }
  const order = pageOrder(CORE, folio, settings?.order).filter((t) => (extraOf(folio, t) ? true : present[t]))
  const num = (t: string) => pad2(order.indexOf(t) + 2)
  const ID: Record<string, string> = { projects: 'l-work', achievements: 'l-ach', skills: 'l-skills', roles: 'l-path', interests: 'l-int' }
  const LABEL: Record<string, string> = { projects: 'Projects', achievements: 'Achievements', skills: 'Skills', roles: kinds.length === 1 ? kinds[0]! : 'The path', interests: 'Interests' }
  const COUNT: Record<string, number> = { projects: folio.projects.length, achievements: honours.length, skills: folio.skills.length, roles: path.length, interests: folio.interests.length }
  const index = [
    { id: 'l-about', label: 'About me', n: 0 },
    ...order.map((t) => {
      const x = extraOf(folio, t)
      return x ? { id: `l-x-${x.id}`, label: x.title, n: x.items.length } : { id: ID[t]!, label: LABEL[t]!, n: COUNT[t]! }
    }),
  ]

  const intro = me.intro.trim()
  const readSize = intro.length < 140 ? 5 : intro.length < 260 ? 4.1 : intro.length < 420 ? 3.3 : 2.6
  const facts = joined([me.level, me.school, me.location], ' · ')
  const wordSize = fitSize(me.name.toUpperCase(), 100, 15, 0.8)

  // The menu: Escape closes it, and focus moves in when it opens.
  useEffect(() => {
    if (!menu) return
    menuRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  useTemplateMotion(root, mode, (q) => {
    const once = (trigger: Element, start = 'top 88%') => ({ trigger, start, once: true })
    const undo: (() => void)[] = []
    const out = 'cubic-bezier(0.23, 1, 0.32, 1)'
    gsap.from(q('.l-hero .l-in'), { y: 14, opacity: 0, duration: 0.8, ease: out, stagger: 0.07, delay: 0.1 })
    gsap.from(q('.l-top-facts > span:not(.l-pixels)'), { opacity: 0, duration: 0.5, ease: 'steps(4)', stagger: 0.12, delay: 0.3 })
    q('.l-word').forEach((w) => gsap.from(w, { yPercent: 45, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: once(w, 'top 96%') }))

    // From the work onward, headings decode out of pixel glyphs, then their lines settle.
    q('.l-head').forEach((h) => {
      const tl = gsap.timeline({ scrollTrigger: once(h) })
      tl.from(h.querySelector('.l-eyebrow'), { opacity: 0, duration: 0.4, ease: 'steps(4)' })
        .from(h.querySelector('.l-h2'), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.6, ease: 'steps(12)' }, 0.05)
        .add(() => decode(h.querySelector('.l-decode'), 650), 0.05)
      const sub = h.querySelector('.l-sub')
      if (sub) tl.from(sub, { y: 10, opacity: 0, duration: 0.7, ease: out }, 0.35)
    })
    // The focal moment: each project picture resolves out of pixels, top left first.
    q('[data-px]').forEach((el) => undo.push(pixelate(el as HTMLElement)))
    // Titles glitch briefly when pointed at, and settle on the real words.
    q('.l-tile-title, .l-entry-title').forEach((t) => {
      const span = t.querySelector<HTMLElement>('.l-decode')
      if (!span) return
      const on = () => decode(span, 320)
      t.addEventListener('pointerenter', on)
      undo.push(() => t.removeEventListener('pointerenter', on))
    })
    // Years on the band flick through digits like a counter before they land.
    q('.l-entry-year').forEach((y) => ScrollTrigger.create({ ...once(y), onEnter: () => decode(y as HTMLElement, 700, '0123456789') }))
    // The path draws its rail as it is read; each stop lights as it is passed.
    const rail = q('.l-path-rail')[0]
    if (rail) gsap.fromTo(rail, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.l-path-wrap', start: 'top 70%', end: 'bottom 70%', scrub: true } })
    q('.l-step').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 70%', onEnter: () => s.setAttribute('data-lit', ''), onLeaveBack: () => s.removeAttribute('data-lit') }))
    // The top strip names the section being read, decoding each change.
    const live = q('.l-top-live')[0] as HTMLElement | undefined
    const strip = q('.l-top-facts')[0]
    if (live && strip)
      q('[data-strip]').forEach((sec) =>
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 45%',
          end: 'bottom 45%',
          onToggle: (st) => {
            if (st.isActive) {
              live.textContent = sec.getAttribute('data-strip') ?? ''
              strip.setAttribute('data-live', '')
              decode(live, 380)
            } else if (!q('[data-strip]').some((x) => ScrollTrigger.isInViewport(x, 0.55))) strip.removeAttribute('data-live')
          },
        }),
      )
    q('.l-rise').forEach((el) => gsap.from(el, { y: 22, opacity: 0, duration: 0.8, ease: out, scrollTrigger: once(el) }))
    q('.l-bar').forEach((el) => gsap.from(el, { opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: once(el, 'top 94%') }))
    q('.l-cell-n').forEach((el) => {
      const n = Number(el.getAttribute('data-n') ?? 0)
      const v = { n: 0 }
      gsap.to(v, { n, duration: 1.3, ease: 'power2.out', scrollTrigger: once(el, 'top 94%'), onUpdate: () => (el.textContent = String(Math.round(v.n))) })
    })
    // The introduction fills in, word by word, as it is read.
    const words = q('.l-read .l-w')
    const read = q('.l-read')[0]
    if (words.length && read) {
      root.current?.setAttribute('data-reading', '')
      ScrollTrigger.create({
        trigger: read,
        start: 'top 80%',
        end: 'bottom 45%',
        onUpdate: (st) => words.forEach((w, i) => w.toggleAttribute('data-on', i < Math.round(st.progress * words.length))),
      })
    }
    return () => undo.forEach((f) => f())
  })

  const extra = (x: ExtraSection) => (
    <section id={`l-x-${x.id}`} className="l-sec l-xsec" data-section={`x:${x.id}`} aria-labelledby={`l-xh-${x.id}`} data-strip={`${num(`x:${x.id}`)} / ${x.title}`}>
      <div className="l-wrap">
        <Head id={`l-xh-${x.id}`} n={num(`x:${x.id}`)} label={extraInfo(x.type).label} title={x.title} />
        <div className="l-rise">
          <ExtraBody section={x} template="linen" />
        </div>
      </div>
    </section>
  )

  const np = folio.projects.length
  const strip = (t: string) => `${num(t)} / ${LABEL[t]}`
  const wideAt = (i: number) => (layout === 'list' ? true : layout === 'grid' ? false : np % 2 === 1 && i === 0)

  const blocks: Record<string, ReactNode> = {
    projects: np > 0 && (
      <section id="l-work" className="l-sec" aria-labelledby="l-h-work" data-strip={strip('projects')}>
        <div className="l-wrap">
          <Head id="l-h-work" n={num('projects')} label="Selected work" title="Projects" sub="Things I have made, built and studied." />
          <div className="l-tiles" data-layout={layout}>
            {folio.projects.map((p, i) => (
              <Tile key={p.id} p={p} i={i} wide={wideAt(i)} />
            ))}
          </div>
          {contactHref && <Bar prompt="Want to know more about a project?" action="Get in touch" to={contactHref} />}
        </div>
      </section>
    ),
    achievements: honours.length > 0 && (
      <section id="l-ach" className="l-sec l-band" aria-labelledby="l-h-ach" data-strip={strip('achievements')}>
        <div className="l-wrap">
          <Head id="l-h-ach" n={num('achievements')} label="Recognition" title="Achievements" sub={honours.length > 1 ? 'Results and recognition, the most recent first.' : 'Results and recognition.'} dark />
          <ol className="l-ledger">
            {honours.map((a, i) => {
              const y = years(a.date)?.[1]
              return (
                <li key={a.id} className="l-entry l-rise" data-entry={a.id}>
                  <p className="l-entry-year">{y ?? (a.date.trim() || '—')}</p>
                  <div className="l-entry-main">
                    <h3 className="l-entry-title" aria-label={a.title}>
                      <span className="l-decode" aria-hidden="true">
                        {a.title}
                      </span>
                    </h3>
                    {a.organisation && <p className="l-entry-org">{a.organisation}</p>}
                    {a.description && <p className="l-text">{a.description}</p>}
                  </div>
                  <div className="l-entry-end">
                    {i === 0 && honours.length > 1 && <p className="l-flag">Most recent</p>}
                    {a.link && (
                      <a className="l-entry-link" href={href(a.link)} target="_blank" rel="noreferrer">
                        See the result <Dots />
                      </a>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    ),
    skills: folio.skills.length > 0 && (
      <section id="l-skills" className="l-sec" aria-labelledby="l-h-skills" data-strip={strip('skills')}>
        <div className="l-wrap">
          <Head id="l-h-skills" n={num('skills')} label="What I do" title="Skills" sub="What I can do, and where I use it." />
          <Rows rows={skillRows} interactive={full} />
        </div>
      </section>
    ),
    roles: path.length > 0 && (
      <section id="l-path" className="l-sec" aria-labelledby="l-h-path" data-strip={strip('roles')}>
        <div className="l-wrap">
          <Head id="l-h-path" n={num('roles')} label="The path" title={pathTitle} sub={path.length > 1 ? 'Where my time goes, the most recent first.' : 'Where my time goes.'} />
          <div className="l-path-wrap">
          <span className="l-path-rail" aria-hidden="true" />
          <ol className="l-path">
            {path.map((s, i) => (
              <li key={s.id} className="l-step l-rise" data-entry={s.id} data-now={(i === 0 && s.now) || undefined}>
                <div className="l-step-when">
                  <p className="l-step-time">{s.when || '—'}</p>
                  <p className="l-tag">{s.kind}</p>
                </div>
                <span className="l-step-dot" aria-hidden="true" />
                <div className="l-step-main">
                  <h3 className="l-step-role">{s.role}</h3>
                  {s.org && <p className="l-step-org">{s.org}</p>}
                  {s.text && <p className="l-text">{s.text}</p>}
                </div>
                {i === 0 && s.now && <p className="l-flag l-step-now">Now</p>}
              </li>
            ))}
          </ol>
          </div>
        </div>
      </section>
    ),
    interests: folio.interests.length > 0 && (
      <section id="l-int" className="l-sec" aria-labelledby="l-h-int" data-strip={strip('interests')}>
        <div className="l-wrap">
          <Head id="l-h-int" n={num('interests')} label="Beyond the classroom" title="Interests" sub="What I care about outside the timetable." />
          <Interests items={folio.interests} interactive={full} />
        </div>
      </section>
    ),
  }

  return (
    <div ref={root} className="tpl-linen" data-mode={mode} style={{ ['--word' as string]: wordSize } as CSSProperties}>
      {showTop && (
        <header className="l-top">
          <div className="l-wrap l-top-in">
            <a className="l-top-name" href="#l-hero">
              {me.name}
            </a>
            {(me.level || me.school) && (
              <p className="l-top-facts">
                <Pixels />
                <span className="l-top-now">
                  {me.level && <span className="l-top-level">{me.level}</span>}
                  {me.level && me.school && <span className="l-top-sep" aria-hidden="true" />}
                  {me.school && <span className="l-top-school">{me.school}</span>}
                </span>
                <span className="l-top-live" aria-hidden="true" />
              </p>
            )}
            <button type="button" className="l-menu-btn" aria-expanded={menu} aria-controls="l-menu" tabIndex={full ? 0 : -1} onClick={() => setMenu(true)}>
              Menu <Dots />
            </button>
          </div>
        </header>
      )}

      {showTop && full && (
        <div id="l-menu" ref={menuRef} className="l-menu" role="dialog" aria-modal="true" aria-label="Sections" hidden={!menu}>
          <div className="l-wrap l-menu-in">
            <div className="l-menu-top">
              <p className="l-top-name">{me.name}</p>
              <button type="button" className="l-menu-btn" onClick={() => setMenu(false)}>
                Close <Dots />
              </button>
            </div>
            <div className="l-menu-grid">
              <div className="l-menu-who">
                <Portrait media={me.portrait} name={me.name} />
                <p className="l-name">{me.name}</p>
                {facts && <p className="l-small">{facts}</p>}
                {mail && (
                  <a className="l-mail" href={href(mail)}>
                    {mail}
                  </a>
                )}
              </div>
              <nav aria-label="Sections">
                <ol className="l-menu-list">
                  {index.map((x, i) => (
                    <li key={x.id}>
                      <a href={`#${x.id}`} onClick={() => setMenu(false)}>
                        <span className="l-menu-n">{pad2(i + 1)}</span>
                        <span className="l-menu-label">{x.label}</span>
                        {x.n > 0 && <span className="l-menu-count">{x.n}</span>}
                        <Dots />
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </div>
        </div>
      )}

      <section id="l-hero" className="l-hero" data-edit="about" aria-labelledby="l-name">
        <div className="l-wrap l-hero-grid" data-side={latestPics.length > 0 || honours[0] ? true : undefined}>
          <div className="l-hero-me">
            <div className="l-id l-in">
              <Portrait media={me.portrait} name={me.name} />
              <div className="l-id-text">
                {me.location && (
                  <p className="l-status">
                    <span className="l-status-dot" aria-hidden="true" />
                    {me.location}
                  </p>
                )}
                <h1 id="l-name" className="l-name">
                  {me.name}
                </h1>
                {(me.level || me.school) && <p className="l-small">{joined([me.level, me.school], ' · ')}</p>}
              </div>
            </div>
            {me.headline && <p className="l-statement l-in">{me.headline}</p>}
            {(np > 0 || mail) && (
              <div className="l-actions l-in">
                {np > 0 && (
                  <a className="l-btn" href="#l-work">
                    <span>See my projects</span>
                    <Dots />
                  </a>
                )}
                {mail && (
                  <a className="l-mail" href={href(mail)}>
                    {mail}
                  </a>
                )}
              </div>
            )}
          </div>
          {latestPics.length > 0 ? (
            <aside className="l-latest l-in" aria-labelledby="l-latest-h">
              <p id="l-latest-h" className="l-latest-h">
                <span>Latest work</span>
                <span className="l-latest-n">
                  {latestPics.length} of {np}
                </span>
              </p>
              <ul className="l-thumbs" data-count={latestPics.length}>
                {latestPics.map((p) => (
                  <li key={p.id}>
                    <a href="#l-work" className="l-thumb-link">
                      <MediaFrame media={p.media} className="l-thumb" label="Project picture" style={{ aspectRatio: '4 / 5' }} />
                      <span className="l-thumb-title">{p.title}</span>
                      {joined([p.category, p.date], ' · ') && <span className="l-thumb-meta">{joined([p.category, p.date], ' · ')}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          ) : honours[0] ? (
            <aside className="l-latest l-latest-honour l-in" aria-labelledby="l-latest-h">
              <p id="l-latest-h" className="l-latest-h">
                <span>Latest recognition</span>
              </p>
              {years(honours[0].date) && <p className="l-latest-year">{years(honours[0].date)![1]}</p>}
              <p className="l-latest-title">{honours[0].title}</p>
              {honours[0].organisation && <p className="l-small">{honours[0].organisation}</p>}
            </aside>
          ) : null}
        </div>
        <div className="l-wrap">
          <Word name={me.name} />
        </div>
        {counts.length > 0 && (
          <div className="l-wrap">
            <dl className="l-cells" data-count={counts.length}>
              {counts.map((c) => (
                <div key={c.one} className="l-cell">
                  <dt>{c.n === 1 ? c.one : c.many}</dt>
                  <dd className="l-cell-n" data-n={c.n}>
                    {c.n}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <section id="l-about" className="l-sec l-about" aria-labelledby="l-h-about" data-edit="about" data-strip="01 / About me">
        <div className="l-wrap">
          <p className="l-eyebrow l-center">
            <span className="l-slash">//</span> <span className="l-eyebrow-n">01</span> About me
          </p>
          <h2 id="l-h-about" className="l-sr">
            About {me.name}
          </h2>
          {intro ? (
            <p className="l-read" style={{ ['--read' as string]: `${readSize}cqi` } as CSSProperties}>
              <Words text={intro} />
            </p>
          ) : (
            <p className="l-read" style={{ ['--read' as string]: '4cqi' } as CSSProperties}>
              {joined([`Hi, I’m ${me.name}`, facts], ' — ')}.
            </p>
          )}
          {(facts || contactHref || np > 0) && (
            <Bar prompt={facts || 'A closer look at who I am'} action={contactHref ? 'Get in touch' : 'See my projects'} to={contactHref || '#l-work'} />
          )}
        </div>
      </section>

      {order.map((t) => {
        const x = extraOf(folio, t)
        return <Fragment key={t}>{x ? extra(x) : tagged(blocks[t], t)}</Fragment>
      })}

      {!hasAny(folio) && (
        <section className="l-sec">
          <div className="l-wrap">
            <p className="l-sub l-center">Projects, achievements and everything else appear here as they are added.</p>
          </div>
        </section>
      )}

      <footer className="l-foot">
        <div className="l-wrap">
          <div className="l-foot-top">
            <ul className="l-foot-links">
              {index.map((x) => (
                <li key={x.id}>
                  <a href={`#${x.id}`}>{x.label}</a>
                </li>
              ))}
            </ul>
            <div className="l-foot-me">
              {mail && (
                <a className="l-mail" href={href(mail)}>
                  {mail}
                </a>
              )}
              {facts && <p className="l-small">{facts}</p>}
            </div>
          </div>
          <Word name={me.name} foot />
          <div className="l-foot-bar">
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
