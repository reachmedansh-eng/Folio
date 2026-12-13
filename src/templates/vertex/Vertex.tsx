import { Fragment, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { ExtraSection, Media, Project } from '../../folio/model'
import { MediaFrame, extraOf, fitSize, gsap, hasAny, joined, pageOrder, tagged, useTemplateMotion, years, type TemplateProps } from '../kit'
import { ExtraBody, href } from '../extras'
import { extraInfo } from '../../folio/extras'
import SystemCube from './SystemCube'
import SourceView from './SourceView'
import './vertex.css'

/** Movable sections. The opening (nav, hero, about) and the footer stay in place. */
const CORE = ['projects', 'trajectory', 'skills', 'outside']

/**
 * VERTEX — the developer portfolio.
 * A dark, precise single page: a portrait hero with a statement and real counts, the work as
 * stacked case cards, an about statement that lights up as it is read, recognition on a lime
 * band, skills as a keyboard, the path as a commit log, interests as lab cards, and a footer
 * that ends on the student's name.
 */

const pad2 = (n: number) => String(n).padStart(2, '0')
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const word = (n: number) => WORDS[n] ?? String(n)
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'F'

/** The opening sentences of a text, up to about `max` characters (always at least one). */
function lead(text: string, max = 200): string {
  const parts = text.match(/[^.!?]+[.!?]+(\s|$)/g)
  if (!parts) return text.trim()
  let out = ''
  for (const p of parts) {
    if (out && (out + p).length > max) break
    out += p
  }
  return out.trim() || text.trim()
}

/** A heading with its last word(s) in the accent, the way every section is titled. */
function Lit({ text, n = 1 }: { text: string; n?: number }) {
  const words = text.trim().split(/\s+/)
  if (words.length <= n) return <span className="v-lit">{text}</span>
  return (
    <>
      {words.slice(0, -n).join(' ')} <span className="v-lit">{words.slice(-n).join(' ')}</span>
    </>
  )
}

const Arrow = ({ down = false }: { down?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="v-arrow-ic">
    {down ? <path d="M8 2.5v10M3.5 8.5 8 13l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" /> : <path d="M2.5 8h10M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />}
  </svg>
)

function Button({ to, children, primary = false, down = false, external = false }: { to: string; children: ReactNode; primary?: boolean; down?: boolean; external?: boolean }) {
  return (
    <a className="v-btn" data-primary={primary || undefined} href={to} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      <span>{children}</span>
      <span className="v-btn-chip">
        <Arrow down={down} />
      </span>
    </a>
  )
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="v-eyebrow">
      <span className="v-lit">//</span> {children}
    </p>
  )
}

/** A portrait, or a designed monogram when the student has not added one. */
function Portrait({ media, name, className }: { media: Media | null; name: string; className?: string }) {
  return media?.src ? (
    <MediaFrame media={media} className={className} label="Portrait" priority />
  ) : (
    <div className={`v-mono-panel ${className ?? ''}`} role="img" aria-label={`${name}, no photo added`}>
      <span className="v-mono-initials" aria-hidden="true">{initials(name)}</span>
    </div>
  )
}

function Case({ p, i, n }: { p: Project; i: number; n: number }) {
  const pic = Boolean(p.media?.src)
  return (
    <article className="v-case" data-entry={p.id} data-pic={pic || undefined} aria-labelledby={`v-p-${p.id}`}>
      <div className="v-case-text">
        <div className="v-case-top">
          <p className="v-mono">
            <span className="v-lit">{pad2(i + 1)}</span> <span className="v-dim">of</span> {pad2(n)}
          </p>
          <p className="v-mono">{joined([p.category, p.date], ' · ')}</p>
        </div>
        <div className="v-case-body">
          <h3 id={`v-p-${p.id}`} className="v-case-title">
            {p.title}
          </h3>
          {p.description && <p className="v-text v-case-desc">{p.description}</p>}
          {p.supporting && (
            <div className="v-case-metric">
              <p className="v-case-outcome">{p.supporting}</p>
              <p className="v-mono v-dim">Outcome</p>
            </div>
          )}
          {p.technologies.length > 0 && (
            <ul className="v-chips" aria-label="Made with">
              {p.technologies.map((t) => (
                <li key={t} className="v-chip">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {p.link && (
            <div className="v-case-cta">
              <Button to={p.link} external>
                Open project
              </Button>
            </div>
          )}
        </div>
      </div>
      {pic ? (
        <div className="v-case-pic">
          <MediaFrame media={p.media} label="Project picture" fallbackAspect={1} />
          {p.category && <span className="v-pill">{p.category}</span>}
        </div>
      ) : (
        <div className="v-case-pic v-case-pic-empty" aria-hidden="true">
          <span className="v-pill">{p.category || 'Project'}</span>
          <span className="v-case-ghost">{pad2(i + 1)}</span>
        </div>
      )}
    </article>
  )
}

/** Skills as a keyboard: rows by area, one key per skill, the chosen key described alongside. */
function Stack({ skills, interactive }: { skills: TemplateProps['folio']['skills']; interactive: boolean }) {
  const rows = useMemo(() => {
    const m = new Map<string, typeof skills>()
    for (const s of skills) {
      const k = s.area.trim() || 'Skills'
      m.set(k, [...(m.get(k) ?? []), s])
    }
    return [...m.entries()]
  }, [skills])
  const flat = rows.flatMap(([, list]) => list)
  const [active, setActive] = useState(flat[0]?.id)
  const cur = flat.find((s) => s.id === active) ?? flat[0]
  if (!cur) return null
  const at = flat.indexOf(cur)
  return (
    <div className="v-stack">
      <div className="v-board">
        {rows.map(([area, list], r) => (
          <div key={area} className="v-board-row">
            <p className="v-mono v-board-area">
              {area} <span className="v-dim">{pad2(list.length)}</span>
            </p>
            <ul className="v-keys" style={{ ['--shift' as string]: `${r * 16}px` }}>
              {list.map((s) => (
                <li key={s.id} data-entry={s.id}>
                  <button type="button" className="v-key" aria-pressed={s.id === cur.id} tabIndex={interactive ? 0 : -1} onMouseEnter={() => setActive(s.id)} onFocus={() => setActive(s.id)} onClick={() => setActive(s.id)}>
                    <span className="v-key-n">{pad2(flat.indexOf(s) + 1)}</span>
                    <span className="v-key-name">{s.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <aside className="v-keycard" aria-live="polite">
        <div className="v-keycard-top">
          <p className="v-mono v-dim">
            key {pad2(at + 1)} of {pad2(flat.length)}
          </p>
          <span className="v-tag">{cur.area.trim() || 'Skills'}</span>
        </div>
        <p className="v-keycard-name">{cur.name}</p>
        <span className="v-keycard-bar" aria-hidden="true" />
        {cur.context ? <p className="v-keycard-ctx">{cur.context}</p> : <p className="v-keycard-ctx v-dim">No notes on this one yet.</p>}
      </aside>
    </div>
  )
}

interface LogRow {
  id: string
  kind: string
  when: string
  start: number
  end: number
  now: boolean
  role: string
  org: string
  text: string
}

export default function Vertex({ folio, mode, settings }: TemplateProps) {
  const root = useRef<HTMLDivElement>(null)
  const { identity: me } = folio
  const full = mode === 'full'
  const contact = folio.extras.find((x) => x.type === 'contact')
  const mail = contact?.items.map((i) => i.link).find((l) => /@/.test(l)) ?? ''
  const contactHref = contact ? `#v-x-${contact.id}` : ''

  const log: LogRow[] = [
    ...folio.experiences.map((e) => ({ id: e.id, kind: 'Experience', when: e.timeframe, role: e.role, org: e.organisation, text: joined([e.description, e.contribution], ' ') })),
    ...folio.leadership.map((l) => ({ id: l.id, kind: 'Leadership', when: l.timeframe, role: l.role, org: l.organisation, text: joined([l.description, l.contribution], ' ') })),
    ...folio.extracurriculars.map((x) => ({ id: x.id, kind: 'Activity', when: x.timeframe, role: x.activity, org: x.role, text: joined([x.description, x.contribution], ' ') })),
  ]
    .map((r) => {
      const y = years(r.when)
      return { ...r, start: y?.[0] ?? 0, end: y?.[1] ?? 0, now: /present|now|current/i.test(r.when) }
    })
    .sort((a, b) => Number(b.now) - Number(a.now) || b.end - a.end || b.start - a.start)

  const orgs = [...new Set([...folio.experiences.map((e) => e.organisation), ...folio.leadership.map((l) => l.organisation), ...folio.achievements.map((a) => a.organisation)].map((o) => o.trim()).filter(Boolean))]
  const latest = [...folio.achievements].sort((a, b) => (years(b.date)?.[1] ?? 0) - (years(a.date)?.[1] ?? 0))[0]
  const stats = [
    { n: folio.projects.length, label: folio.projects.length === 1 ? 'Project built' : 'Projects built' },
    { n: folio.achievements.length, label: folio.achievements.length === 1 ? 'Award or result' : 'Awards and results' },
    { n: folio.skills.length, label: folio.skills.length === 1 ? 'Skill in use' : 'Skills in use' },
  ].filter((s) => s.n > 0)
  const status = [
    me.school && ['school', me.school],
    me.level && ['level', me.level],
    me.location && ['based in', me.location],
  ].filter(Boolean) as [string, string][]
  const outside = folio.interests.length
  const nav = [
    folio.projects.length > 0 && { id: 'v-work', label: 'Work' },
    { id: 'v-about', label: 'About' },
    (folio.achievements.length > 0 || log.length > 0) && { id: 'v-path', label: 'Path' },
    folio.skills.length > 0 && { id: 'v-stack', label: 'Stack' },
    folio.interests.length > 0 && { id: 'v-lab', label: 'Lab' },
  ].filter(Boolean) as { id: string; label: string }[]
  const statement = me.headline || me.name
  const cube = me.portraitStyle === 'cube'
  const quote = (v: string) => `'${v.replace(/'/g, '’')}'`
  const source = [
    `const student = { name: ${quote(me.name)}, headline: ${quote(me.headline)}, school: ${quote(me.school)}, level: ${quote(me.level)}, based: ${quote(me.location)} };`,
    `student.skills = [${folio.skills.map((x) => quote(x.name)).join(', ')}];`,
    `student.projects = [${folio.projects.map((x) => quote(x.title)).join(', ')}];`,
    `export default render(student);`,
  ].join(' ')
  const aboutPic = folio.interests.find((x) => x.media?.src)?.media ?? null
  const introLead = me.intro ? lead(me.intro) : ''

  // Native sticky stacking does the deck; motion only adds the read-through and the settle.
  useTemplateMotion(root, mode, (q) => {
    const words = q('.v-about-words span')
    if (words.length) gsap.fromTo(words, { color: 'var(--ink-3)' }, { color: 'var(--ink)', stagger: 0.04, ease: 'none', scrollTrigger: { trigger: '.v-about-words', start: 'top 80%', end: 'bottom 45%', scrub: true } })
    const cards = q('.v-case')
    cards.forEach((card, i) => {
      if (i === cards.length - 1) return
      gsap.to(card, { scale: 0.95, ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 120px', scrub: true } })
    })
    gsap.from(q('.v-hero-copy > *'), { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07 })
    gsap.from(q('.v-hero-portrait'), { opacity: 0, duration: 1.4, ease: 'power2.out' })

    // After Projects: each part arrives once, in reading order, then stays put.
    const once = (trigger: Element, start = 'top 85%') => ({ trigger, start, once: true })
    const later = q('.v-path, .v-stack-sec, .v-lab, .v-xsec, .v-foot')
    later.forEach((sec) => {
      const head = sec.querySelector('.v-head')
      if (head) {
        const tl = gsap.timeline({ scrollTrigger: once(head) })
        const eyebrow = head.querySelector('.v-eyebrow')
        if (eyebrow) tl.from(eyebrow, { x: -14, opacity: 0, duration: 0.6, ease: 'expo.out' })
        tl.from(head.querySelector('.v-h2'), { y: 34, clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.out' }, 0.08)
        const side = head.querySelector('.v-head-side')
        if (side) tl.from(side, { opacity: 0, y: 10, duration: 0.7, ease: 'power2.out' }, 0.3)
      }
    })
    q('.v-band').forEach((band) => {
      gsap.from(band, { clipPath: 'inset(12% 0% 12% 0%)', duration: 1.2, ease: 'expo.inOut', scrollTrigger: once(band, 'top 92%') })
      gsap.from(band.querySelectorAll('.v-awards li'), { y: 28, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.09, scrollTrigger: once(band.querySelector('.v-awards') ?? band, 'top 82%') })
    })
    q('.v-log li').forEach((li) => {
      const tl = gsap.timeline({ scrollTrigger: once(li, 'top 86%') })
      tl.from(li.querySelector('.v-log-dot'), { scale: 0, duration: 0.5, ease: 'back.out(2)' })
        .from(li.querySelectorAll('.v-log-when, .v-log-body, .v-log-kind'), { x: -16, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.06 }, 0.05)
    })
    q('.v-board').forEach((board) => gsap.from(board.querySelectorAll('.v-key'), { y: 16, opacity: 0, duration: 0.55, ease: 'expo.out', stagger: 0.035, scrollTrigger: once(board, 'top 80%') }))
    q('.v-keycard').forEach((card) => gsap.from(card, { y: 28, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: once(card, 'top 82%') }))
    q('.v-labs').forEach((list) => gsap.from(list.children, { y: 40, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.1, scrollTrigger: once(list, 'top 84%') }))
    // a slow drift inside the lab pictures while they pass
    q('.v-lab-pic img').forEach((img) => gsap.fromTo(img, { yPercent: -5, scale: 1.1 }, { yPercent: 5, scale: 1.1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } }))
    q('.v-xsec .tx').forEach((tx) => gsap.from(tx, { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: once(tx) }))
    q('.v-foot').forEach((foot) => {
      gsap.from(foot.querySelectorAll('.v-foot-line, .v-foot-mail'), { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: once(foot) })
      gsap.from(foot.querySelectorAll('.v-foot-links li'), { y: 12, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.04, scrollTrigger: once(foot) })
      const name = foot.querySelector('.v-foot-name')
      if (name) gsap.from(name, { yPercent: 38, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: once(name, 'top 96%') })
    })
  })

  const head = (id: string, eyebrow: string, title: ReactNode, side?: ReactNode) => (
    <header className="v-head">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 id={id} className="v-h2">
          {title}
        </h2>
      </div>
      {side && <div className="v-head-side">{side}</div>}
    </header>
  )

  const extra = (x: ExtraSection) => (
    <section id={`v-x-${x.id}`} className="v-section v-xsec" data-section={`x:${x.id}`} aria-labelledby={`v-xh-${x.id}`}>
      <div className="v-wrap">
        {head(`v-xh-${x.id}`, extraInfo(x.type).label, <Lit text={x.title} />)}
        <ExtraBody section={x} template="vertex" />
      </div>
    </section>
  )

  const blocks: Record<string, ReactNode> = {
    projects: folio.projects.length > 0 && (
      <section id="v-work" className="v-section v-work" aria-labelledby="v-h-work">
        <div className="v-wrap">
          {head(
            'v-h-work',
            'Selected work',
            <>
              {word(folio.projects.length)} {folio.projects.length === 1 ? 'project' : 'projects'}, <span className="v-lit">in detail.</span>
            </>,
            <p className="v-mono">
              <span className="v-dim">{pad2(folio.projects.length)}</span> {folio.projects.length === 1 ? 'Project' : 'Projects'}
            </p>,
          )}
          <div className="v-deck" data-count={folio.projects.length}>
            {folio.projects.map((p, i) => (
              <Case key={p.id} p={p} i={i} n={folio.projects.length} />
            ))}
          </div>
        </div>
      </section>
    ),
    trajectory: (folio.achievements.length > 0 || log.length > 0) && (
      <div id="v-path" className="v-path">
        {folio.achievements.length > 0 && (
          <section className="v-band" aria-labelledby="v-h-rec">
            <div className="v-wrap">
              <header className="v-head">
                <div>
                  <p className="v-eyebrow">// Recognition</p>
                  <h2 id="v-h-rec" className="v-h2">
                    Results, <span className="v-mark">on the record.</span>
                  </h2>
                </div>
                <p className="v-mono v-head-side">
                  {pad2(folio.achievements.length)} {folio.achievements.length === 1 ? 'entry' : 'entries'}
                </p>
              </header>
              <ul className="v-awards" data-count={folio.achievements.length}>
                {folio.achievements.map((a) => (
                  <li key={a.id} data-entry={a.id}>
                    {(years(a.date)?.[1] ?? a.date) ? <p className="v-award-year">{years(a.date)?.[1] ?? a.date}</p> : <p className="v-award-year v-award-year-none" aria-hidden="true" />}
                    <h3 className="v-award-title">
                      {a.link ? (
                        <a href={a.link} target="_blank" rel="noreferrer">
                          {a.title}
                        </a>
                      ) : (
                        a.title
                      )}
                    </h3>
                    {a.organisation && <p className="v-mono">{a.organisation}</p>}
                    {a.description && <p className="v-award-text">{a.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
        {log.length > 0 && (
          <section className="v-section v-career" aria-labelledby="v-h-career">
            <div className="v-wrap">
              {head(
                'v-h-career',
                'log --path',
                <>
                  {word(log.length)} {log.length === 1 ? 'role' : 'roles'}, <span className="v-lit">in order.</span>
                </>,
                <p className="v-text v-career-note">Experience, leadership and activities, newest first.</p>,
              )}
              <ol className="v-log">
                {log.map((r, i) => (
                  <li key={r.id} data-entry={r.id}>
                    <div className="v-log-when">
                      <p className="v-mono">{r.when ? r.when.replace(/\s*[–-]\s*/, ' to ') : '—'}</p>
                    </div>
                    <span className="v-log-rail" aria-hidden="true">
                      <span className="v-log-dot" />
                    </span>
                    <div className="v-log-body">
                      <p className="v-mono v-log-meta">
                        {i === 0 && r.now && (
                          <span className="v-lit v-log-head">
                            <span className="v-dot" aria-hidden="true" /> now
                          </span>
                        )}
                        {i === log.length - 1 && log.length > 1 && <span className="v-dim"># first entry</span>}
                        {r.org && <span>{r.org}</span>}
                      </p>
                      <h3 className="v-log-role">{r.role}</h3>
                      {r.text && <p className="v-text">{r.text}</p>}
                    </div>
                    <span className="v-tag v-log-kind">{r.kind}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}
      </div>
    ),
    skills: folio.skills.length > 0 && (
      <section id="v-stack" className="v-section v-stack-sec" aria-labelledby="v-h-stack">
        <div className="v-wrap">
          {head(
            'v-h-stack',
            'The stack',
            <>
              The skills I <span className="v-lit">reach for.</span>
            </>,
            <p className="v-mono">
              {pad2(folio.skills.length)} skills <span className="v-dim">·</span> {pad2(new Set(folio.skills.map((s) => s.area.trim() || 'Skills')).size)} groups
            </p>,
          )}
          <Stack skills={folio.skills} interactive={full} />
        </div>
      </section>
    ),
    outside: outside > 0 && (
      <section id="v-lab" className="v-section v-lab" aria-labelledby="v-h-lab">
        <div className="v-wrap">
          {head(
            'v-h-lab',
            'Interests',
            <>
              What I explore when <span className="v-lit">nobody</span> asks.
            </>,
          )}
          <ul className="v-labs" data-count={outside}>
            {folio.interests.map((it) => (
              <li key={it.id} className="v-lab-card" data-entry={it.id} data-pic={it.media?.src ? true : undefined}>
                {it.media?.src && (
                  <div className="v-lab-pic">
                    <MediaFrame media={it.media} label="Picture" fallbackAspect={16 / 10} />
                    <span className="v-pill">Interest</span>
                  </div>
                )}
                <h3 className="v-lab-title">{it.name}</h3>
                {it.description && <p className="v-text">{it.description}</p>}
                {!it.media?.src && <p className="v-mono v-lab-foot">Interest</p>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
  }

  return (
    <div ref={root} className="tpl-vertex" data-mode={mode} style={{ ['--foot-size']: fitSize(me.name, 96, 19, 0.5) } as CSSProperties}>
      <header className="v-nav">
        <div className="v-wrap v-nav-in">
          <a href="#v-top" className="v-brand">
            <span className="v-brand-name">{me.name}</span>
            <span className="v-cursor" aria-hidden="true" />
          </a>
          <nav aria-label="Sections" className="v-links">
            <ul>
              {nav.map((n, i) => (
                <li key={n.id}>
                  <a href={`#${n.id}`}>
                    <span className="v-dim">{pad2(i + 1)}</span> {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="v-nav-end">
            {(me.level || me.school) && (
              <p className="v-mono v-status">
                <span className="v-dot" aria-hidden="true" /> {joined([me.level, me.school], ' · ')}
              </p>
            )}
            {contactHref && (
              <a className="v-btn v-btn-sm" href={contactHref}>
                Get in touch
              </a>
            )}
          </div>
        </div>
      </header>

      <section id="v-top" className="v-hero" data-edit="about" aria-label="Introduction">
        <div className="v-hero-portrait" data-style={cube ? 'cube' : undefined}>
          {cube ? <SystemCube mode={mode} /> : <Portrait media={me.portrait} name={me.name} />}
          {!cube && full && me.portrait?.src && <SourceView media={me.portrait} source={source} />}
          {!cube && full && me.portrait?.src && <p className="v-mono v-dim v-source-hint">Move over the picture to read the source</p>}
          {latest && (
            <div className="v-commit" aria-hidden="true">
              <p className="v-mono v-commit-top">
                <span>
                  <span className="v-dot" /> <span className="v-lit">latest</span>
                </span>
                <span className="v-dim">{latest.organisation}</span>
              </p>
              <p className="v-mono v-commit-title">{latest.title}</p>
              {latest.date && <p className="v-mono v-dim">{latest.date}</p>}
            </div>
          )}
        </div>
        <div className="v-wrap v-hero-in">
          <div className="v-hero-copy">
            <Eyebrow>{joined([me.name, me.level, me.school], ' · ')}</Eyebrow>
            <h1 className="v-hero-title">
              <Lit text={statement} n={statement.trim().split(/\s+/).length > 4 ? 2 : 1} />
            </h1>
            <div className="v-hero-row">
              {introLead && <p className="v-text v-hero-text">{introLead}</p>}
              <div className="v-hero-btns">
                {folio.projects.length > 0 && (
                  <Button to="#v-work" primary>
                    See the work
                  </Button>
                )}
                {contactHref && (
                  <Button to={contactHref} down>
                    Get in touch
                  </Button>
                )}
              </div>
            </div>
            {stats.length > 0 && (
              <dl className="v-stats">
                {stats.map((s) => (
                  <div key={s.label}>
                    <dt className="v-mono">{s.label}</dt>
                    <dd>{s.n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </section>

      {orgs.length >= 3 && (
        <section className="v-strip" aria-label="Organisations">
          <div className="v-wrap">
            <Eyebrow>Worked with</Eyebrow>
          </div>
          <div className="v-marquee" aria-hidden="true">
            <div className="v-marquee-track">
              {[0, 1].map((k) => (
                <span key={k} className="v-marquee-set">
                  {orgs.map((o) => (
                    <span key={o}>
                      {o}
                      <span className="v-dim"> / </span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
          <ul className="v-sr">
            {orgs.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </section>
      )}

      {status.length > 0 && (
        <div className="v-wrap v-statusrow">
          {status.map(([k, v], i) => (
            <p key={k} className="v-mono">
              {i === 0 && <span className="v-dot" aria-hidden="true" />} <span className="v-dim">{k}:</span> {v}
            </p>
          ))}
        </div>
      )}

      <section id="v-about" className="v-section v-about" aria-labelledby="v-h-about" data-edit="about">
        <div className="v-wrap v-about-grid" data-pic={aboutPic ? true : undefined}>
          <div>
            <Eyebrow>About</Eyebrow>
            <h2 id="v-h-about" className="v-sr">
              About {me.name}
            </h2>
            <p className="v-about-words">
              {(me.intro || statement).split(/\s+/).map((w, i) => (
                <span key={i}>{w} </span>
              ))}
            </p>
          </div>
          {aboutPic && (
            <div className="v-about-side">
              <MediaFrame media={aboutPic} className="v-about-pic" label="Picture" fallbackAspect={4 / 5} />
            </div>
          )}
        </div>
        {status.length > 0 && (
          <div className="v-wrap v-now">
            <div className="v-now-head">
              <p className="v-mono">
                <span className="v-dot" aria-hidden="true" /> Now
              </p>
            </div>
            <dl className="v-now-grid">
              {status.map(([k, v]) => (
                <div key={k}>
                  <dt className="v-mono v-dim">{k[0]!.toUpperCase() + k.slice(1)}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              {me.headline && me.headline !== statement && (
                <div>
                  <dt className="v-mono v-dim">Focus</dt>
                  <dd>{me.headline}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </section>

      {pageOrder(CORE, folio, settings?.order).map((t) => {
        const x = extraOf(folio, t)
        return <Fragment key={t}>{x ? extra(x) : tagged(blocks[t], t)}</Fragment>
      })}

      {!hasAny(folio) && (
        <section className="v-section">
          <div className="v-wrap">
            <p className="v-text">Projects, roles and skills appear here as they are added.</p>
          </div>
        </section>
      )}

      <footer className="v-foot">
        <div className="v-wrap">
          <div className="v-foot-top">
            <div>
              <p className="v-foot-line">{me.headline || me.name}</p>
              {mail && (
                <p className="v-foot-mail">
                  <span className="v-mono v-dim">Write to me</span>
                  <a href={href(mail)}>{mail}</a>
                </p>
              )}
            </div>
            <ul className="v-foot-links">
              {nav.map((n) => (
                <li key={n.id}>
                  <a href={`#${n.id}`}>{n.label}</a>
                </li>
              ))}
              {contactHref && (
                <li>
                  <a href={contactHref}>Contact</a>
                </li>
              )}
            </ul>
          </div>
          <div className="v-foot-bar">
            <p className="v-mono">{me.location ? <>Based in {me.location}</> : me.school}</p>
            <p className="v-mono v-dim">
              © {new Date().getFullYear()} {me.name}. Made with Folio.
            </p>
          </div>
          <p className="v-foot-name" aria-hidden="true">
            {me.name}
          </p>
        </div>
      </footer>
    </div>
  )
}
