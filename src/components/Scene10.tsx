import type { CSSProperties } from 'react'
import gsap from 'gsap'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SCENES } from '../data/scenes'
import { ICON, ICON_IN_BOX, SCENE10_PIECES, SCENE10_SCALE, accentFor, boxInFigure } from '../data/scene10'
import { ROUTES } from '../routes'

const pct = (b: { left: number; top: number; width: number; height: number }): CSSProperties => ({
  left: `${b.left}%`,
  top: `${b.top}%`,
  width: `${b.width}%`,
  height: `${b.height}%`,
})

/** Must match the portrait/narrow breakpoint in index.css */
const PHONE = '(max-aspect-ratio: 4/5), (max-width: 600px)'

/** Faint version of a category accent: the established colour, softened toward white */
const faint = (accent: string) => `color-mix(in srgb, ${accent} 62%, #ffffff)`

/**
 * The supplied Folio icon and the seven supplied piece files, stacked in the same box as the
 * character from scenes 01–09. Only one of the two is ever visible: the icon until the
 * separation begins, then the pieces.
 */
export function Scene10Rig() {
  return (
    <div className="s10-rig" data-s10-rig aria-hidden="true">
      <img className="s10-icon" data-s10-icon src={ICON.src} alt="" width={ICON.width} height={ICON.height} style={pct(ICON_IN_BOX)} draggable={false} />
      {SCENE10_PIECES.map((p) => (
        <div key={p.key} className="s10-piece" data-s10-piece={p.key} style={pct(boxInFigure(p))}>
          <img src={p.src} alt="" draggable={false} />
          {/* Colour is multiplied onto the piece itself, so its edges and shading stay as supplied */}
          <span
            className="s10-tint"
            data-s10-tint={p.key}
            style={{ WebkitMaskImage: `url(${p.src})`, maskImage: `url(${p.src})`, backgroundColor: faint(accentFor(p.key)) }}
          />
        </div>
      ))}
    </div>
  )
}

/** The single closing message and call to action. */
export function Scene10Message() {
  return (
    <section className="s10" aria-labelledby="scene-10-title">
      <h2 id="scene-10-title" className="s10-title" data-s10-reveal>
        Assemble Your Folio.
      </h2>
      <p className="s10-copy" data-s10-reveal>
        Create an account and start building your own story.
      </p>
      <div data-s10-reveal>
        <Link to={ROUTES.credentials} className="btn-solid s10-cta">
          Get Started
          <ArrowRight aria-hidden="true" strokeWidth={1.75} />
        </Link>
      </div>
    </section>
  )
}

type Q = (selector: string) => Element[]

/** Timeline positions for Scene 10, relative to the end of Scene 09 */
const AT = {
  uiOut: 0.1,
  move: 0.6,
  split: 2.0,
  colour: 3.75,
  message: 5.15,
}
/** Timeline length Scene 10 needs, including a short hold at the end */
export const SCENE10_DURATION = 7

/**
 * Scene 09 → Scene 10, appended to the master scroll timeline at time `t0`.
 * Complete Folio → centred → separates into its seven pieces → faint colour, one by one → message and CTA.
 */
export function buildScene10(tl: gsap.core.Timeline, q: Q, t0: number, rise: number) {
  const last = SCENES[SCENES.length - 1]
  const rig = q('[data-s10-rig]')[0] as HTMLElement
  const frame = q('.frame')[0] as HTMLElement
  const figure = q('[data-figure]')[0] as HTMLElement
  const probe = q('[data-unit-probe]')[0] as HTMLElement
  const pieces = q('[data-s10-piece]') as HTMLElement[]

  const phone = () => window.matchMedia(PHONE).matches
  const scale = () => (phone() ? SCENE10_SCALE.mobile : SCENE10_SCALE.desktop)
  const unit = () => probe.offsetWidth / 1000

  // Hidden states are applied once, up front, so nothing in Scene 10 can flash before its moment.
  gsap.set(rig, { autoAlpha: 0 })
  gsap.set(pieces, { autoAlpha: 0 })
  gsap.set(q('[data-s10-tint]'), { opacity: 0 })
  gsap.set(q('[data-s10-reveal]'), { autoAlpha: 0, y: 24 * rise })

  // 1. Scene 09's interface steps away; only the wordmark and the white figure stay.
  tl.to(q(`[data-scene="${SCENES.length - 1}"] [data-el]`), { autoAlpha: 0, y: -28 * rise, stagger: 0.025, duration: 0.3, ease: 'power2.in' }, t0 + AT.uiOut)
  tl.to([...q('.rail'), ...q('.progress'), ...q('.nav-links'), ...q('.nav .btn-outline')], { autoAlpha: 0, duration: 0.3 }, t0 + AT.uiOut + 0.05)
  tl.to([...q(`[data-tint="${last.piece}"]`), ...q(`[data-glow="${last.piece}"]`)], { opacity: 0, duration: 0.3 }, t0 + AT.uiOut + 0.1)
  tl.to(q('[data-floor]'), { autoAlpha: 0, duration: 0.4 }, t0 + AT.uiOut + 0.1)
  tl.set(q(`[data-scene="${SCENES.length - 1}"]`), { autoAlpha: 0 }, t0 + AT.move)

  // 2. The supplied icon replaces the character in the same frame, then glides to the centre and holds.
  tl.set(rig, { autoAlpha: 1 }, t0 + AT.move)
  tl.set(q('[data-character]'), { autoAlpha: 0 }, t0 + AT.move)
  tl.to(
    rig,
    {
      x: () => frame.clientWidth / 2 - (figure.offsetLeft + figure.offsetWidth / 2),
      y: () => frame.clientHeight / 2 - (figure.offsetTop + figure.offsetHeight / 2),
      scale,
      duration: 1.0,
      ease: 'power3.inOut',
    },
    t0 + AT.move,
  )

  // 3. Separation. In one frame the icon is exchanged for its seven pieces, each already in its
  //    place in the figure; they then leave from the top down in a soft stagger and settle.
  const split = t0 + AT.split
  tl.set(q('[data-s10-icon]'), { autoAlpha: 0 }, split)
  tl.set(pieces, { autoAlpha: 1 }, split)

  const release: Record<string, number> = {
    cap: 0,
    headLeft: 0.04,
    headRight: 0.07,
    torsoLeft: 0.11,
    torsoRight: 0.14,
    baseLeft: 0.18,
    baseRight: 0.21,
  }
  SCENE10_PIECES.forEach((p) => {
    const el = q(`[data-s10-piece="${p.key}"]`)[0] as HTMLElement
    const offset = (axis: 'x' | 'y') => {
      const s = scale()
      const target = (phone() ? p.mobile : p.desktop)[axis === 'x' ? 0 : 1] * unit()
      const current =
        axis === 'x'
          ? el.offsetLeft + el.offsetWidth / 2 - rig.offsetWidth / 2
          : el.offsetTop + el.offsetHeight / 2 - rig.offsetHeight / 2
      return (target - current * s) / s
    }
    tl.to(el, { x: () => offset('x'), y: () => offset('y'), duration: 1.4, ease: 'power2.inOut' }, split + release[p.key])
  })

  // 4. Once everything has settled, each piece takes on its category colour, faintly, in scene order.
  SCENE10_PIECES.forEach((p, k) => {
    tl.to(q(`[data-s10-tint="${p.key}"]`), { opacity: 1, duration: 0.45, ease: 'sine.inOut' }, t0 + AT.colour + k * 0.14)
  })

  // 5. The message, then the supporting line, then the call to action.
  tl.to(q('[data-s10-reveal]'), { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.22, ease: 'power3.out' }, t0 + AT.message)
}
