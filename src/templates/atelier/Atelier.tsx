import { Fragment, Suspense, lazy, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import type { ExtraSection, Media, Project } from '../../folio/model'
import { MediaFrame, fitSize, gsap, extraOf, hasAny, joined, pageOrder, pictures, tagged, prefersStill, useTemplateMotion, type TemplateProps } from '../kit'
import type { WallPiece } from './AtelierWall'
import { ExtraBody } from '../extras'
import './atelier.css'

/** Movable sections, in the studio's own order. The title poster and the close stay in place. */
const CORE = ['series', 'honours', 'interests', 'history', 'materials']

const AtelierWall = lazy(() => import('./AtelierWall'))

/**
 * ATELIER — the poster series.
 * Every project is printed as its own poster: a cropped picture in one spot ink, the title
 * overprinted across it in another. The posters stack onto the wall one by one; the wall
 * then pulls back (WebGL) to show every piece together. Achievements are set as giant type,
 * interests as a pinned-up collage, and the close crops the name at the bottom edge.
 */

const pad2 = (n: number) => String(n).padStart(2, '0')
const WORD = ['No', 'One', 'Two', 'Three', 'Four', 'Five']
const LAYOUTS = ['crop', 'split', 'column', 'crop', 'split'] as const

/** A picture printed in one ink: darks take the ink, lights stay paper. */
function Duo({ media, ink, className, label = 'Picture', priority }: { media: Media | null; ink: 'blue' | 'orange'; className?: string; label?: string; priority?: boolean }) {
  return (
    <div className={`a-duo ${className ?? ''}`} data-ink={ink}>
      <MediaFrame media={media} label={label} priority={priority} />
    </div>
  )
}

function Poster({ p, i, n, forced }: { p: Project; i: number; n: number; forced?: (typeof LAYOUTS)[number] }) {
  const layout = p.media?.src ? (forced ?? LAYOUTS[i % LAYOUTS.length]) : 'type'
  const ink = i % 2 ? 'orange' : 'blue'
  const over = ink === 'blue' ? 'orange' : 'blue'
  const words = p.title.split(' ')
  return (
    <article className="a-poster" data-entry={p.id} data-layout={layout} data-ink={ink} aria-labelledby={`a-p-${p.id}`}>
      <div className="a-sheet">
        {layout !== 'type' && <Duo media={p.media} ink={ink} className="a-poster-img" />}
        <span className="a-sweep" data-ink={over} aria-hidden="true" />
        <p className="a-poster-no" aria-hidden="true">
          {pad2(i + 1)}
        </p>
        <h3 id={`a-p-${p.id}`} className="a-poster-title" data-ink={over} style={{ '--fs': fitSize(words.reduce((a, w) => (w.length > a.length ? w : a), ''), layout === 'column' ? 34 : 60, layout === 'type' ? 17 : 12, 0.62) } as CSSProperties}>
          {words.map((w, k) => (
            <span key={k}>{w}</span>
          ))}
        </h3>
        <div className="a-credits">
          <p className="a-credit-desc">{p.description}</p>
          <dl>
            <div>
              <dt>No.</dt>
              <dd>
                {pad2(i + 1)} of {pad2(n)}
              </dd>
            </div>
            {p.date && (
              <div>
                <dt>Year</dt>
                <dd>{p.date}</dd>
              </div>
            )}
            {p.category && (
              <div>
                <dt>Type</dt>
                <dd>{p.category}</dd>
              </div>
            )}
            {p.technologies.length > 0 && (
              <div>
                <dt>Made with</dt>
                <dd>{p.technologies.join(', ')}</dd>
              </div>
            )}
          </dl>
          {p.link && (
            <a className="a-link" href={p.link} target="_blank" rel="noreferrer">
              See the work
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export default function Atelier({ folio, mode, settings }: TemplateProps) {
  const forced = settings?.projects && settings.projects !== 'auto' ? (settings.projects as (typeof LAYOUTS)[number]) : undefined
  const root = useRef<HTMLDivElement>(null)
  const { identity: me } = folio
  const live = mode === 'full' && typeof window !== 'undefined' && !prefersStill()
  const n = folio.projects.length
  const lead = pictures(folio)[0] ?? me.portrait ?? null
  const [first, ...rest] = me.name.trim().split(/\s+/)
  const wallProgress = useRef(0)

  const pieces: WallPiece[] = useMemo(
    () => [
      ...folio.projects.map((p) => ({ title: p.title, src: p.media?.src ?? null, aspect: p.media?.aspect ?? 4 / 5, ink: 'blue' as const })),
      ...folio.interests.map((it) => ({ title: it.name, src: it.media?.src ?? null, aspect: it.media?.aspect ?? 1, ink: 'orange' as const })),
    ],
    [folio],
  )
  const showWall = pieces.length >= 3
  const history = [
    { key: 'experiences', title: 'Experiences', list: folio.experiences.map((e) => ({ id: e.id, a: e.role, b: e.organisation, when: e.timeframe, text: `${e.description} ${e.contribution}`.trim() })) },
    { key: 'leadership', title: 'Leadership', list: folio.leadership.map((e) => ({ id: e.id, a: e.role, b: e.organisation, when: e.timeframe, text: `${e.description} ${e.contribution}`.trim() })) },
    { key: 'extracurriculars', title: 'Extracurriculars', list: folio.extracurriculars.map((e) => ({ id: e.id, a: e.activity, b: e.role, when: e.timeframe, text: `${e.description} ${e.contribution}`.trim() })) },
  ].filter((g) => g.list.length > 0)

  useTemplateMotion(root, mode, (q) => {
    // Title poster: the picture is printed first, then the name lands in register.
    gsap.from('.a-title .a-duo', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' })
    gsap.from('.a-title-name > span', { x: 26, y: -10, opacity: 0, duration: 0.7, ease: 'power4.out', stagger: 0.12, delay: 0.7 })
    // The series stacks: each arriving poster slaps down over the last, which sinks back.
    const posters = q('.a-poster')
    posters.forEach((poster, k) => {
      const sheet = poster.querySelector('.a-sheet')
      const next = posters[k + 1]
      if (next && window.innerWidth > 860)
        gsap.to(sheet, { scale: 0.92, filter: 'brightness(0.55)', ease: 'none', scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } })
      // a band of the other ink sweeps the sheet once as it arrives
      gsap.fromTo(poster.querySelector('.a-sweep'), { yPercent: -100 }, { yPercent: 100, duration: 1.1, ease: 'power2.inOut', scrollTrigger: { trigger: poster, start: 'top 55%' } })
      gsap.from(poster.querySelectorAll('.a-poster-title > span'), { yPercent: 50, opacity: 0, duration: 0.6, ease: 'power4.out', stagger: 0.07, scrollTrigger: { trigger: poster, start: 'top 45%' } })
    })
    // The wall pulls back as its section is scrolled.
    const wall = q('.a-wall')[0]
    if (wall) gsap.to(wallProgress, { current: 1, ease: 'none', scrollTrigger: { trigger: wall, start: 'top top', end: 'bottom bottom', scrub: true } })
    // Collage pieces are pinned up one at a time.
    q('.a-scrap').forEach((s, k) => gsap.from(s, { y: 60, rotate: k % 2 ? 6 : -6, opacity: 0, duration: 0.8, ease: 'power4.out', scrollTrigger: { trigger: s, start: 'top 88%' } }))
    q('[data-a-rise]').forEach((el) => gsap.from(el, { yPercent: 40, opacity: 0, duration: 0.7, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%' } }))
  })

  const extra = (x: ExtraSection) => (
    <section className="a-xsec" data-section={`x:${x.id}`} aria-label={x.title}>
      <h2 className="a-h2">{x.title}</h2>
      <div className="a-xsec-body">
        <ExtraBody section={x} template="atelier" />
      </div>
    </section>
  )

  const blocks: Record<string, ReactNode> = {
    series: n > 0 && (
        <section className="a-series-wrap" aria-labelledby="a-h-series">
          <h2 id="a-h-series" className="a-h2">
            Projects
          </h2>
          <div className="a-deck" data-live={live || undefined}>
            {folio.projects.map((p, i) => (
              <Poster key={p.id} data-entry={p.id} p={p} i={i} n={n} forced={forced} />
            ))}
          </div>
        </section>
    ),
    wall: showWall && (
        <section className="a-wall" data-live={live || undefined} aria-label="Every piece on one wall">
          <div className="a-wall-stage">
            {live ? (
              <Suspense fallback={null}>
                <AtelierWall pieces={pieces} progress={wallProgress} />
              </Suspense>
            ) : (
              <ul className="a-wall-static" aria-hidden="true">
                {pieces.map((pc, i) => (
                  <li key={i} style={{ aspectRatio: String(pc.aspect) }}>
                    {pc.src ? <Duo media={{ src: pc.src, alt: '', aspect: pc.aspect }} ink={pc.ink} /> : <span className="a-wall-type" data-ink={pc.ink}>{pc.title}</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="a-wall-caption">
              {pieces.length} pieces, one wall.
            </p>
          </div>
        </section>
    ),
    honours: folio.achievements.length > 0 && (
        <section className="a-honours" aria-labelledby="a-h-honours">
          <h2 id="a-h-honours" className="a-h2">
            Achievements
          </h2>
          <ol>
            {folio.achievements.map((a) => (
              <li key={a.id} data-entry={a.id} data-a-rise>
                <h3>{a.link ? <a href={a.link} target="_blank" rel="noreferrer">{a.title}</a> : a.title}</h3>
                <p className="a-honour-meta">
                  <span className="a-honour-year">{a.date}</span> {joined([a.organisation && `${a.organisation}.`, a.description], ' ')}
                </p>
              </li>
            ))}
          </ol>
        </section>
    ),
    interests: folio.interests.length > 0 && (
        <section className="a-collage" aria-labelledby="a-h-int">
          <h2 id="a-h-int" className="a-h2">
            Interests
          </h2>
          <ul className="a-scraps" data-count={folio.interests.length}>
            {folio.interests.map((it, i) => (
              <li key={it.id} data-entry={it.id} className="a-scrap" data-i={i}>
                {it.media?.src ? <Duo media={it.media} ink={i % 2 ? 'blue' : 'orange'} /> : <span className="a-scrap-type">{it.name}</span>}
                <div className="a-scrap-cap">
                  <h3>{it.name}</h3>
                  <p>{it.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
    ),
    history: history.length > 0 && (
        <section className="a-history" aria-labelledby="a-h-history">
          <div className="a-history-sheet">
            <h2 id="a-h-history" className="a-h2 a-h2-ink">
              {history.length === 1 ? history[0].title : 'Studio history'}
            </h2>
            <div className="a-history-cols" data-count={history.length}>
              {history.map((g) => (
                <div key={g.key}>
                  {history.length > 1 && <h3 className="a-col-h">{g.title}</h3>}
                  <ol>
                    {g.list.map((r) => (
                      <li key={r.id} data-entry={r.id}>
                        <p className="a-role">{r.a}</p>
                        <p className="a-role-meta">
                          {joined([r.b, r.when])}
                        </p>
                        <p className="a-role-text">{r.text}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </section>
    ),
    materials: folio.skills.length > 0 && (
        <section className="a-materials" aria-labelledby="a-h-mat">
          <h2 id="a-h-mat" className="a-h2">
            Skills
          </h2>
          <ul>
            {folio.skills.map((s, i) => (
              <li key={s.id} data-entry={s.id} data-weight={i % 2 ? 'light' : 'heavy'} data-a-rise>
                <span className="a-mat">{s.name}</span>
                <span className="a-mat-ctx">
                  {joined([s.area && `${s.area}.`, s.context], ' ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
    ),
  }

  return (
    <div ref={root} className="tpl-atelier" data-mode={mode}>
      {/* Title poster */}
      <header className="a-title" data-edit="about">
        <div className="a-sheet">
          {lead && <Duo media={lead} ink="blue" className="a-title-img" label="Lead picture" priority />}
          <p className="a-series">{n ? `A series of ${WORD[n].toLowerCase()} ${n === 1 ? 'work' : 'works'}` : 'A series in progress'}</p>
          <h1 className="a-title-name" style={{ fontSize: fitSize([first, ...rest].reduce((a, w) => (w.length > a.length ? w : a), ''), 88, 21, 0.62) }}>
            <span className="a-w-heavy">{first}</span>
            {rest.length > 0 && <span className="a-w-light">{rest.join(' ')}</span>}
          </h1>
          <p className="a-title-headline">{me.headline}</p>
          <p className="a-title-meta">
            {me.school}
            {me.school && <br />}
            {joined([me.level, me.location])}
          </p>
        </div>
      </header>

      <section className="a-intro" aria-label="Introduction" data-edit="about">
        <p data-a-rise>{me.intro}</p>
      </section>

      {/* The series */}
      {pageOrder(CORE, folio, settings?.order).map((t) => {
        const x = extraOf(folio, t)
        return (
          <Fragment key={t}>
            {x ? extra(x) : tagged(blocks[t], t)}
            {/* The wall always follows the series it gathers */}
            {t === 'series' && blocks.wall}
          </Fragment>
        )
      })}

      {!hasAny(folio) && (
        <section className="a-empty">
          <p>The studio is open. Each project added is printed as the next poster in the series.</p>
        </section>
      )}

      {/* Close: the name, cropped by the bottom edge */}
      <footer className="a-close">
        <div className="a-close-top">
          <p>{me.headline}</p>
          <p className="a-made">Made with Folio</p>
        </div>
        <p className="a-close-name" style={{ fontSize: fitSize(me.name, 92, 30, 0.6) }}>
          <span>{me.name}</span>
        </p>
      </footer>
    </div>
  )
}
