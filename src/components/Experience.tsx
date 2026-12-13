import { appPath } from '../lib/appPath'
import { useCallback, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { useGSAP } from '@gsap/react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ROUTES } from '../routes'
import { INTRO_GREY, SCENES } from '../data/scenes'
import { Character } from './Character'
import { SCENE10_DURATION, Scene10Message, Scene10Rig, buildScene10 } from './Scene10'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, useGSAP)

const LAST = SCENES.length - 1
/** Scroll length of Scene 10, in viewport heights */
const SCENE10_LENGTH = SCENE10_DURATION
const TOTAL = LAST + SCENE10_LENGTH
/** Scroll distance of one scene, in viewport heights */
const PACE = 0.78
/**
 * One scene-to-scene transition, as fractions of a scene. The copy, the active puzzle piece
 * and the progress markers all change inside the same window and hand over at the same
 * instant (`swap`), with a hold on either side where the scene simply rests.
 */
const BEAT = { start: 0.26, swap: 0.55, end: 0.86 }
const pad = (n: number) => String(n).padStart(2, '0')

export function Experience() {
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)

  const goTo = useCallback((index: number) => {
    const st = trigger.current
    if (!st) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = st.start + (st.end - st.start) * (index / TOTAL)
    gsap.to(window, { scrollTo: y, duration: reduced ? 0 : 1.1, ease: 'power3.inOut', overwrite: true })
  }, [])

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const rise = reduced ? 0 : 1
      const q = gsap.utils.selector(root)

      // Scenes 02–09 start hidden; the hero is what loads.
      gsap.set(q('[data-scene]:not([data-scene="0"])'), { autoAlpha: 0 })
      gsap.set(q('[data-tint]'), { opacity: 0 })
      gsap.set(q('[data-glow]'), { opacity: 0 })

      // Page-load: the one orchestrated entrance.
      const intro = gsap.timeline({ defaults: { ease: 'expo.out', duration: reduced ? 0 : 1.3 } })
      intro
        .from(q('[data-character]'), { autoAlpha: 0, y: 30 * rise, duration: reduced ? 0 : 1.6 }, 0)
        .from(q('[data-floor]'), { autoAlpha: 0, scaleX: 0.6, duration: reduced ? 0 : 1.8 }, 0.1)
        .from(q('[data-scene="0"] [data-line] > span'), { yPercent: 105 * rise, stagger: 0.1 }, 0.2)
        .from(q('[data-scene="0"] [data-fade], [data-chrome]'), { autoAlpha: 0, y: 16 * rise, stagger: 0.06 }, 0.5)

      const tl = gsap.timeline({
        defaults: { ease: 'sine.inOut' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${window.innerHeight * TOTAL * PACE}`,
          pin: true,
          // The story follows the scroll position directly. A short smoothing keeps it fluid;
          // there is no snapping, so nothing moves unless the visitor moves it.
          scrub: 0.55,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const t = self.progress * TOTAL
            const active = t > LAST + 0.3 ? LAST + 1 : Math.min(LAST, Math.floor(t + (1 - BEAT.swap)))
            root.current?.setAttribute('data-active', String(active))
          },
        },
      })

      const elements = (i: number) => q(`[data-scene="${i}"] [data-el]`)
      const hero = [...q('[data-scene="0"] [data-line]'), ...q('[data-scene="0"] [data-fade]')]

      SCENES.forEach((_, i) => tl.addLabel(`scene-${i}`, i))

      for (let i = 0; i < LAST; i++) {
        const from = SCENES[i]
        const to = SCENES[i + 1]
        const t = i

        const out = BEAT.swap - BEAT.start
        const into = BEAT.end - BEAT.swap

        // Copy: the outgoing lines lift away up to the swap, the incoming lines rise from it.
        tl.to(i === 0 ? hero : elements(i), { autoAlpha: 0, y: -28 * rise, stagger: 0.012, duration: out - 0.05, ease: 'power1.in' }, t + BEAT.start)
        tl.set(q(`[data-scene="${i}"]`), { autoAlpha: 0 }, t + BEAT.swap)
        tl.set(q(`[data-scene="${i + 1}"]`), { autoAlpha: 1 }, t + BEAT.swap)
        tl.fromTo(
          elements(i + 1),
          { autoAlpha: 0, y: 32 * rise },
          { autoAlpha: 1, y: 0, stagger: 0.014, duration: into - 0.07, ease: 'power2.out', immediateRender: false },
          t + BEAT.swap,
        )

        // The piece hand-over crosses at the same instant: the previous piece returns to white
        // as the next takes its accent, so the figure and the words always name the same piece.
        if (from.piece && from.piece !== to.piece) {
          tl.to(q(`[data-tint="${from.piece}"]`), { opacity: 0, duration: 0.3 }, t + BEAT.swap - 0.22)
          tl.to(q(`[data-glow="${from.piece}"]`), { opacity: 0, duration: 0.26 }, t + BEAT.swap - 0.22)
        }
        if (to.piece) {
          const tint = q(`[data-tint="${to.piece}"]`)
          if (from.piece === to.piece) {
            // Scene 02 → 03: the same mortarboard turns from grey to its accent.
            tl.to(tint, { backgroundColor: to.accent, duration: 0.36 }, t + BEAT.swap - 0.18)
          } else {
            tl.to(tint, { opacity: 1, duration: 0.3 }, t + BEAT.swap - 0.08)
          }
          if (to.accent !== INTRO_GREY) tl.to(q(`[data-glow="${to.piece}"]`), { opacity: 1, duration: 0.3 }, t + BEAT.swap - 0.04)
        }

        // Progress: the rail and the bottom segment travel with the scroll across the whole
        // window; the counter and tagline turn over at the swap.
        tl.to(q('[data-rail-dot]'), { y: () => railStep() * (i + 1), duration: BEAT.end - BEAT.start }, t + BEAT.start)
        tl.fromTo(q(`[data-seg="${i + 1}"]`), { scaleX: 0 }, { scaleX: 1, duration: BEAT.end - BEAT.start, ease: 'none', immediateRender: false }, t + BEAT.start)
        tl.to(q('[data-roll]'), { yPercent: (-100 / SCENES.length) * (i + 1), duration: 0.24 }, t + BEAT.swap - 0.12)
        tl.to(q(`[data-tagline="${i}"]`), { autoAlpha: 0, y: -10 * rise, duration: 0.18 }, t + BEAT.swap - 0.2)
        tl.fromTo(
          q(`[data-tagline="${i + 1}"]`),
          { autoAlpha: 0, y: 10 * rise },
          { autoAlpha: 1, y: 0, duration: 0.22, immediateRender: false },
          t + BEAT.swap,
        )
      }
      // Scene 10 — Assemble Your Folio
      buildScene10(tl, q, LAST, rise)
      tl.set({}, {}, TOTAL)

      function railStep() {
        const dots = q('[data-rail-stop]')
        if (dots.length < 2) return 0
        return dots[1].getBoundingClientRect().top - dots[0].getBoundingClientRect().top
      }

      trigger.current = tl.scrollTrigger ?? null
      if (import.meta.env.DEV) (window as unknown as { __folio: unknown }).__folio = { tl, intro }

      // A light, weighted response to the pointer keeps the figure present without floating.
      if (!reduced && window.matchMedia('(pointer: fine)').matches) {
        const fig = q('[data-figure]')[0]
        const xTo = gsap.quickTo(fig, 'x', { duration: 1.2, ease: 'power3.out' })
        const yTo = gsap.quickTo(fig, 'y', { duration: 1.2, ease: 'power3.out' })
        const onMove = (e: PointerEvent) => {
          xTo((e.clientX / window.innerWidth - 0.5) * 14)
          yTo((e.clientY / window.innerHeight - 0.5) * 8)
        }
        window.addEventListener('pointermove', onMove, { passive: true })
        return () => window.removeEventListener('pointermove', onMove)
      }
    },
    { scope: root },
  )

  return (
    <div ref={root} className="stage" data-active="0">
      <div className="frame">
        <span className="unit-probe" data-unit-probe aria-hidden="true" />
        {/* Navigation */}
        <header className="nav" data-chrome>
          <button type="button" className="nav-mark" onClick={() => goTo(0)} aria-label="Folio, back to start">
            <img src={appPath(appPath('/brand/wordmark.png'))} alt="Folio" width={187} height={79} />
          </button>
          <nav className="nav-links" aria-label="Primary">
            <Link to={ROUTES.about}>About</Link>
            <Link to={ROUTES.how}>How It Works</Link>
          </nav>
          <Link to={ROUTES.credentials} className="btn-outline">
            Get Started
          </Link>
        </header>

        {/* The figure */}
        <div className="floor" data-floor aria-hidden="true" />
        <div className="figure" data-figure>
          <Character onSelect={goTo} />
          <Scene10Rig />
        </div>

        {/* Scene 01 */}
        <section className="scene hero" data-scene="0" aria-labelledby="scene-0-title">
          <h1 id="scene-0-title" className="hero-title">
            <span data-line className="line">
              <span>Every piece,</span>
            </span>
            <span data-line className="line line-muted">
              <span>builds your story.</span>
            </span>
          </h1>
          <p data-fade className="hero-copy">
            {SCENES[0].description}
          </p>
          <div data-fade>
            <Link to={ROUTES.credentials} className="btn-solid">
              Get Started
              <ArrowRight aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </div>
        </section>

        {/* Scenes 02–09 */}
        {SCENES.slice(1).map((scene, k) => {
          const i = k + 1
          return (
            <section key={scene.id} className="scene" data-scene={i} aria-labelledby={`scene-${i}-title`}>
              <p data-el className="scene-count">
                {pad(i + 1)} / {pad(SCENES.length)}
              </p>
              <h2 data-el id={`scene-${i}-title`} className="scene-title">
                {scene.id === 'intro' ? (
                  <>
                    It starts
                    <br />
                    with you.
                  </>
                ) : (
                  scene.title
                )}
              </h2>
              {scene.id !== 'intro' && <span data-el className="scene-rule" aria-hidden="true" />}
              <p data-el className="scene-copy">
                {scene.description}
              </p>
              {scene.chips && (
                <ul className="chips" aria-label={`${scene.title} includes`}>
                  {scene.chips.map(({ label, icon: Icon }) => (
                    <li key={label} data-el className="chip">
                      <Icon aria-hidden="true" strokeWidth={1.5} />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}

        <Scene10Message />

        {/* Vertical progress rail */}
        <nav className="rail" aria-label="Scenes" data-chrome>
          <span className="rail-line" aria-hidden="true" />
          {SCENES.map((scene, i) => (
            <button
              key={scene.id}
              type="button"
              data-rail-stop
              className="rail-stop"
              onClick={() => goTo(i)}
              aria-label={`${pad(i + 1)}: ${i === 0 ? 'Start' : scene.title}`}
            />
          ))}
          <span className="rail-dot" data-rail-dot aria-hidden="true">
            <span className="rail-label">
              <span className="roll-window">
                <span data-roll className="roll-track">
                  {SCENES.map((_, i) => (
                    <span key={i}>{pad(i + 1)}</span>
                  ))}
                </span>
              </span>
            </span>
          </span>
        </nav>

        {/* Bottom progress */}
        <footer className="progress" data-chrome aria-hidden="true">
          <span className="progress-count">
            <span className="roll-window">
              <span data-roll className="roll-track">
                {SCENES.map((_, i) => (
                  <span key={i}>{pad(i + 1)}</span>
                ))}
              </span>
            </span>
            <span>&nbsp;/ {pad(SCENES.length)}</span>
          </span>
          <span className="progress-bar">
            {SCENES.map((scene, i) => (
              <span key={scene.id} className="seg">
                <span data-seg={i} className="seg-fill" style={i === 0 ? { transform: 'scaleX(1)' } : undefined} />
              </span>
            ))}
          </span>
          <span className="progress-tagline">
            {SCENES.map((scene, i) => (
              <span key={scene.id} data-tagline={i} style={i === 0 ? undefined : { opacity: 0, visibility: 'hidden' }}>
                {scene.tagline}
              </span>
            ))}
          </span>
        </footer>
      </div>
    </div>
  )
}
