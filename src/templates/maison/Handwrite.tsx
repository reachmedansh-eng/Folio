import { useEffect, useRef, useState, type ReactNode } from 'react'
import { gsap } from '../kit'

/**
 * The opening wordmark, written in by hand.
 *
 * The name stays in its own face (the serif italic), so the finished wordmark is identical to
 * the static one. It is drawn as SVG text measured to the same width, then revealed through a
 * mask: a continuous looping stroke, shaped like joined-up handwriting at the letters' height,
 * sweeps left to right. A fine outline is revealed a moment ahead of the ink, as a nib would
 * trace the edge before the letter fills. The fitted HTML wordmark keeps its place underneath,
 * so nothing shifts; on a very narrow screen where the name wraps, the plain wordmark is shown.
 */

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** A looping, joined-up stroke that covers the band of the letters as it sweeps to the right. */
function writingPath(b: Box) {
  const pad = b.h * 0.12
  const top = b.y - pad
  const bot = b.y + b.h + pad
  const dx = (bot - top) * 0.3
  const x1 = b.x + b.w + dx
  let x = b.x - dx
  let d = `M ${x.toFixed(1)} ${bot.toFixed(1)}`
  while (x < x1) {
    // an upstroke leaning right, a small loop at the top, then down to the line
    d += ` C ${(x + dx * 0.5).toFixed(1)} ${bot.toFixed(1)} ${(x + dx * 1.15).toFixed(1)} ${top.toFixed(1)} ${(x + dx * 0.72).toFixed(1)} ${top.toFixed(1)}`
    d += ` C ${(x + dx * 0.32).toFixed(1)} ${top.toFixed(1)} ${(x + dx * 0.62).toFixed(1)} ${bot.toFixed(1)} ${(x + dx).toFixed(1)} ${bot.toFixed(1)}`
    x += dx
  }
  return { d, width: dx * 1.75 }
}

export default function Handwrite({ name, live, children }: { name: string; live: boolean; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [done, setDone] = useState(!live)
  const ids = useRef(`m-hw-${Math.random().toString(36).slice(2, 8)}`)

  // Measure the name in the wordmark's own face once the font is ready.
  useEffect(() => {
    if (!live) return
    let cancelled = false
    const measure = () => {
      const el = wrap.current
      const svg = el?.querySelector<SVGSVGElement>('.m-hw-measure')
      const text = svg?.querySelector('text')
      const p = el?.querySelector<HTMLElement>('.m-name')
      if (!el || !text || !p || cancelled) return
      // A name that has to wrap keeps the plain wordmark.
      if (getComputedStyle(p).whiteSpace === 'normal') return setDone(true)
      const b = text.getBBox()
      if (b.width) setBox({ x: b.x, y: b.y, w: b.width, h: b.height })
    }
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => requestAnimationFrame(measure))
    return () => {
      cancelled = true
    }
  }, [live, name])

  // Write the name once, when it is in view and the collage above it has settled.
  useEffect(() => {
    const el = wrap.current
    if (!live || !box || !el || done) return
    const root = el.closest('.tpl-maison') as HTMLElement | null
    const paths = [...el.querySelectorAll<SVGPathElement>('.m-hw-stroke')]
    if (paths.length < 2) return
    const lengths = paths.map((p) => p.getTotalLength())
    paths.forEach((p, i) => {
      p.style.strokeDasharray = `${lengths[i]}`
      p.style.strokeDashoffset = `${lengths[i]}`
    })
    let started = false
    let seen = false
    let settled = Boolean(root?.hasAttribute('data-collage'))
    const tl = gsap.timeline({ paused: true, onComplete: () => el.setAttribute('data-written', '') })
    tl.to(paths[0]!, { strokeDashoffset: 0, duration: 2, ease: 'power1.inOut' }, 0)
    tl.to(paths[1]!, { strokeDashoffset: 0, duration: 2, ease: 'power1.inOut' }, 0.22)
    const go = () => {
      if (started || !seen || !settled) return
      started = true
      tl.play()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          seen = true
          go()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    const onCollage = () => {
      settled = true
      go()
    }
    root?.addEventListener('m-collage', onCollage)
    // If the collage never reports (for example it has no pictures), do not wait for it.
    const fallback = window.setTimeout(onCollage, 4200)
    return () => {
      io.disconnect()
      root?.removeEventListener('m-collage', onCollage)
      window.clearTimeout(fallback)
      tl.kill()
    }
  }, [live, box, done])

  const path = box ? writingPath(box) : null
  const pad = box ? box.h * 0.2 : 0
  return (
    <div ref={wrap} className="m-hw" data-live={live && !done ? true : undefined} data-ready={box ? true : undefined}>
      {children}
      {live && !done && (
        <svg className="m-hw-measure" aria-hidden="true">
          <text className="m-hw-text" x="0" y="100" fontSize="100">
            {name}
          </text>
        </svg>
      )}
      {live && !done && box && path && (
        <svg className="m-hw-svg" viewBox={`${box.x} ${box.y - pad * 0.4} ${box.w} ${box.h + pad * 0.8}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <defs>
            <mask id={`${ids.current}-a`} maskUnits="userSpaceOnUse" x={box.x - pad * 3} y={box.y - pad * 3} width={box.w + pad * 6} height={box.h + pad * 6}>
              <path className="m-hw-stroke" d={path.d} fill="none" stroke="#fff" strokeWidth={path.width} strokeLinecap="round" strokeLinejoin="round" />
            </mask>
            <mask id={`${ids.current}-b`} maskUnits="userSpaceOnUse" x={box.x - pad * 3} y={box.y - pad * 3} width={box.w + pad * 6} height={box.h + pad * 6}>
              <path className="m-hw-stroke" d={path.d} fill="none" stroke="#fff" strokeWidth={path.width} strokeLinecap="round" strokeLinejoin="round" />
            </mask>
          </defs>
          <text className="m-hw-text m-hw-outline" x="0" y="100" fontSize="100" mask={`url(#${ids.current}-a)`}>
            {name}
          </text>
          <text className="m-hw-text m-hw-ink" x="0" y="100" fontSize="100" mask={`url(#${ids.current}-b)`}>
            {name}
          </text>
        </svg>
      )}
    </div>
  )
}
