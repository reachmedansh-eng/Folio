import { useEffect, useRef } from 'react'

/**
 * Living ink on the opening page.
 *
 * Every two to three seconds a new mark arrives somewhere in the margins: mostly small droplets
 * and splatters, sometimes a pen stroke or a dry brush mark, rarely a larger splash. Each one is
 * procedural, so no two are alike. A mark starts as a tiny drop, spreads outward with an
 * irregular rim (each direction spreads at its own rate), sometimes sends hair-fine capillaries
 * along the paper or throws satellite droplets, settles with a slightly darker pooled edge, and
 * fades over three to six seconds. Marks keep clear of the headline, facts, pictures and name.
 *
 * Only a handful exist at once, rendering stops when the opening is off screen or the tab is
 * hidden, and the effect switches itself off if the device cannot keep up.
 */

type Kind = 'drop' | 'splatter' | 'pen' | 'brush' | 'splash'

interface Blob {
  x: number
  y: number
  r: number
  /** per-point shape and spread-rate variation around the rim */
  shape: number[]
  rate: number[]
  delay: number
}

interface Mark {
  kind: Kind
  colour: [number, number, number]
  alpha: number
  born: number
  grow: number
  hold: number
  fade: number
  residue: boolean
  blobs: Blob[]
  hairs: { x: number; y: number; a: number; len: number; w: number; bend: number; delay: number }[]
  /** pen and brush marks: points along a curve, each with a pressure */
  trail: { x: number; y: number; w: number; skip: boolean }[]
}

const N = 40
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** A rim that is irregular but smooth: a few sine waves with random phases. */
function rim() {
  const waves = Array.from({ length: 4 }, (_, k) => ({ f: k + 2 + Math.floor(Math.random() * 3), a: rand(0.04, 0.16) / (k + 1), p: rand(0, Math.PI * 2) }))
  const shape = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2
    return 1 + waves.reduce((s, w) => s + w.a * Math.sin(w.f * t + w.p), 0)
  })
  const rw = Array.from({ length: 3 }, () => ({ f: 1 + Math.floor(Math.random() * 3), p: rand(0, Math.PI * 2) }))
  const rate = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2
    return 0.75 + 0.5 * (0.5 + 0.5 * rw.reduce((s, w) => s + Math.sin(w.f * t + w.p), 0) / rw.length)
  })
  return { shape, rate }
}

function blob(x: number, y: number, r: number, delay = 0): Blob {
  return { x, y, r, delay, ...rim() }
}

function parseColour(css: string): [number, number, number] {
  const m = css.match(/\d+(\.\d+)?/g)
  if (css.startsWith('#')) {
    const h = css.slice(1)
    const v = h.length === 3 ? h.split('').map((c) => c + c) : [h.slice(0, 2), h.slice(2, 4), h.slice(4, 6)]
    return v.map((c) => parseInt(c, 16)) as [number, number, number]
  }
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [26, 18, 16]
}
const mixC = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

export default function InkPaper({ live, protect }: { live: boolean; protect: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = canvas.current
    const host = cv?.parentElement
    const g = cv?.getContext('2d')
    if (!live || !cv || !host || !g) return
    const small = window.matchMedia('(max-width: 700px)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5)
    const ink = parseColour(getComputedStyle(host).getPropertyValue('--ink').trim() || '#1a1210')
    const palette: { c: [number, number, number]; w: number }[] = [
      { c: ink, w: 5 },
      { c: mixC(ink, [40, 38, 36], 0.5), w: 3 },
      { c: mixC(ink, [112, 72, 40], 0.7), w: 2 },
      { c: mixC(ink, [92, 62, 42], 0.6), w: 2 },
      { c: mixC(ink, [92, 90, 62], 0.7), w: 0.4 },
    ]
    const total = palette.reduce((s, p) => s + p.w, 0)
    const colour = () => {
      let r = Math.random() * total
      for (const p of palette) if ((r -= p.w) <= 0) return p.c
      return ink
    }

    let W = 0
    let H = 0
    const size = () => {
      W = host.clientWidth
      H = host.clientHeight
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = `${W}px`
      cv.style.height = `${H}px`
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(host)

    const marks: Mark[] = []
    const maxMarks = small ? 3 : 5
    const unit = small ? 0.65 : 1

    /** Areas the ink must keep clear of, in canvas coordinates, padded. */
    const zones = () => {
      const base = host.getBoundingClientRect()
      return [...host.querySelectorAll<HTMLElement>(protect)].map((el) => {
        const r = el.getBoundingClientRect()
        return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }
      })
    }
    const place = (reach: number) => {
      const zs = zones()
      for (let k = 0; k < 16; k++) {
        // favour the margins: an edge-weighted x, any y
        const u = Math.random()
        const x = u < 0.5 ? Math.pow(u * 2, 1.6) * W * 0.5 : W - Math.pow((1 - u) * 2, 1.6) * W * 0.5
        const y = rand(H * 0.04, H * 0.96)
        const pad = reach + 24
        if (zs.every((z) => x < z.x - pad || x > z.x + z.w + pad || y < z.y - pad || y > z.y + z.h + pad)) return { x, y }
      }
      return null
    }

    const spawn = (now: number) => {
      if (marks.length >= maxMarks || !W) return
      const r = Math.random()
      const kind: Kind = r < 0.38 ? 'drop' : r < 0.66 ? 'splatter' : r < 0.8 ? 'pen' : r < 0.92 ? 'brush' : 'splash'
      const R = unit * (kind === 'splash' ? rand(26, 46) : kind === 'drop' ? rand(4, 11) : rand(8, 18))
      const reach = kind === 'pen' || kind === 'brush' ? R * 9 : R * 3
      const at = place(reach)
      if (!at) return
      const m: Mark = {
        kind,
        colour: colour(),
        alpha: kind === 'splash' ? rand(0.16, 0.24) : rand(0.18, 0.34),
        born: now,
        grow: kind === 'pen' || kind === 'brush' ? rand(900, 1400) : rand(700, 1300),
        hold: rand(500, 1400),
        fade: rand(3000, 6000),
        residue: Math.random() < 0.3,
        blobs: [],
        hairs: [],
        trail: [],
      }
      if (kind === 'pen' || kind === 'brush') {
        // a stroke along a gentle curve, with pressure rising and falling
        const len = R * rand(6, 10)
        const a = rand(0, Math.PI * 2)
        const bend = rand(-0.9, 0.9)
        const steps = 60
        for (let i = 0; i <= steps; i++) {
          const t = i / steps
          const ang = a + bend * (t - 0.5)
          const px = at.x + Math.cos(ang) * len * (t - 0.5) + Math.sin(a) * bend * len * 0.15 * Math.sin(t * Math.PI)
          const py = at.y + Math.sin(ang) * len * (t - 0.5) - Math.cos(a) * bend * len * 0.15 * Math.sin(t * Math.PI)
          const pressure = Math.sin(Math.PI * Math.min(1, t * 1.1)) * (0.6 + 0.4 * Math.sin(t * 9 + a))
          m.trail.push({ x: px, y: py, w: (kind === 'pen' ? R * 0.16 : R * 0.55) * Math.max(0.15, pressure), skip: kind === 'brush' && Math.random() < 0.18 })
        }
        m.blobs.push(blob(m.trail[0]!.x, m.trail[0]!.y, R * 0.35))
      } else {
        m.blobs.push(blob(at.x, at.y, R))
        const sats = kind === 'drop' ? (Math.random() < 0.4 ? 1 : 0) : kind === 'splatter' ? Math.floor(rand(3, 8)) : Math.floor(rand(6, 12))
        for (let i = 0; i < sats; i++) {
          const ang = rand(0, Math.PI * 2)
          const d = R * rand(1.3, kind === 'splash' ? 3.2 : 2.4)
          m.blobs.push(blob(at.x + Math.cos(ang) * d, at.y + Math.sin(ang) * d, R * rand(0.08, 0.3), rand(0.15, 0.55)))
        }
        const hairs = kind === 'drop' ? (Math.random() < 0.3 ? 1 : 0) : Math.floor(rand(1, kind === 'splash' ? 6 : 4))
        for (let i = 0; i < hairs; i++) {
          // capillaries run mostly along the paper's horizontal fibres
          const a = (Math.random() < 0.7 ? (Math.random() < 0.5 ? 0 : Math.PI) : rand(0, Math.PI * 2)) + rand(-0.35, 0.35)
          m.hairs.push({ x: at.x, y: at.y, a, len: R * rand(0.8, 2.2), w: rand(0.4, 1.1), bend: rand(-0.4, 0.4), delay: rand(0.45, 0.75) })
        }
      }
      marks.push(m)
      cv.dataset.marks = String(marks.length)
    }

    const drawBlob = (b: Blob, p: number, c: [number, number, number], a: number, soft: number) => {
      if (p <= 0) return
      const pts: [number, number][] = []
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2
        const rr = b.r * b.shape[i]! * Math.pow(p, b.rate[i]!)
        pts.push([b.x + Math.cos(t) * rr, b.y + Math.sin(t) * rr])
      }
      const path = new Path2D()
      path.moveTo((pts[0]![0] + pts[N - 1]![0]) / 2, (pts[0]![1] + pts[N - 1]![1]) / 2)
      for (let i = 0; i < N; i++) {
        const q = pts[i]!
        const n = pts[(i + 1) % N]!
        path.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2)
      }
      // soft halo where the ink is still wicking into the fibres, then the body, then the pooled rim
      g.save()
      g.filter = `blur(${(0.6 + soft * 1.6).toFixed(2)}px)`
      g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * 0.35).toFixed(3)})`
      g.translate(b.x, b.y)
      g.scale(1.08, 1.08)
      g.translate(-b.x, -b.y)
      g.fill(path)
      g.restore()
      g.save()
      g.filter = `blur(${(0.3 + soft * 0.6).toFixed(2)}px)`
      g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * 0.75).toFixed(3)})`
      g.fill(path)
      g.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * 0.5 * Math.min(1, p * 1.4)).toFixed(3)})`
      g.lineWidth = Math.max(0.5, b.r * 0.07)
      g.stroke(path)
      g.restore()
    }

    const draw = (now: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      for (let i = marks.length - 1; i >= 0; i--) {
        const m = marks[i]!
        const age = now - m.born
        const life = m.grow + m.hold + m.fade + (m.residue ? 1500 : 0)
        if (age > life) {
          marks.splice(i, 1)
          continue
        }
        const grow = easeOut(Math.min(1, age / m.grow))
        const fadeT = Math.max(0, age - m.grow - m.hold) / m.fade
        let a = m.alpha * (1 - Math.min(1, fadeT))
        if (m.residue && fadeT >= 0.85) a = Math.max(a, m.alpha * 0.08 * (1 - Math.min(1, (age - m.grow - m.hold - m.fade * 0.85) / (m.fade * 0.15 + 1500))))
        // the first moments: a tiny, darker drop
        a *= Math.min(1, 0.55 + grow)
        const soft = Math.min(1, fadeT * 1.5)
        const c = m.colour
        if (m.trail.length) {
          const upto = Math.floor(grow * (m.trail.length - 1))
          g.save()
          g.filter = `blur(${(0.25 + soft * 0.8).toFixed(2)}px)`
          g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * 0.7).toFixed(3)})`
          for (let k = 0; k <= upto; k++) {
            const t = m.trail[k]!
            if (t.skip) continue
            g.beginPath()
            g.arc(t.x, t.y, Math.max(0.3, t.w), 0, Math.PI * 2)
            g.fill()
          }
          g.restore()
        }
        for (const b of m.blobs) {
          const p = Math.max(0, (grow - b.delay) / (1 - b.delay))
          drawBlob(b, p, c, a, soft)
        }
        if (m.hairs.length) {
          g.save()
          g.lineCap = 'round'
          g.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(a * 0.6).toFixed(3)})`
          for (const h of m.hairs) {
            const p = Math.max(0, (grow - h.delay) / (1 - h.delay))
            if (p <= 0) continue
            const r0 = m.blobs[0]!.r * 0.8
            const sx = h.x + Math.cos(h.a) * r0
            const sy = h.y + Math.sin(h.a) * r0
            const ex = sx + Math.cos(h.a + h.bend) * h.len * p
            const ey = sy + Math.sin(h.a + h.bend) * h.len * p
            g.lineWidth = h.w
            g.beginPath()
            g.moveTo(sx, sy)
            g.quadraticCurveTo(sx + Math.cos(h.a) * h.len * 0.5 * p, sy + Math.sin(h.a) * h.len * 0.5 * p, ex, ey)
            g.stroke()
          }
          g.restore()
        }
      }
    }

    let raf = 0
    let timer = 0
    let visible = true
    let stopped = false
    let last = 0
    let slow = 0
    let frames = 0
    const loop = (now: number) => {
      if (stopped) return
      if (last) {
        const dt = now - last
        frames++
        if (dt > 45) slow++
        // switch off on a device that cannot keep up
        if (frames > 90 && slow / frames > 0.5) {
          stopped = true
          cv.dataset.state = 'off'
          g.clearRect(0, 0, cv.width, cv.height)
          return
        }
      }
      last = now
      draw(now)
      raf = marks.length && visible ? requestAnimationFrame(loop) : 0
      if (!raf) last = 0
    }
    const kick = () => {
      if (!raf && !stopped && visible) raf = requestAnimationFrame(loop)
    }
    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        if (visible && !stopped && document.visibilityState === 'visible') {
          spawn(performance.now())
          kick()
        }
        schedule(rand(2000, 3000))
      }, delay)
    }
    schedule(2500)

    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting)
      if (visible) kick()
    })
    io.observe(host)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      ro.disconnect()
      io.disconnect()
    }
  }, [live, protect])

  return <canvas ref={canvas} className="m-ink" aria-hidden="true" />
}
