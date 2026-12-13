import { useEffect, useRef, useState } from 'react'
import type { Media } from '../../folio/model'
import { prefersStill } from '../kit'

/**
 * "View source" for the hero photo: the picture is redrawn as the student's own profile, set
 * as code, with each character's brightness taken from the photo. Moving over the photo reads
 * the source under the pointer; the toggle opens the whole of it with a scan from the top.
 * A few characters re-type themselves now and then, and a rare one-line offset glitches past.
 * Nothing runs while the hero is off screen, and reduced motion swaps the views without motion.
 */

const CELL_W = 9
const CELL_H = 14
const SCAN_MS = 1100
const LENS = 120

export default function SourceView({ media, source }: { media: Media; source: string }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [open, setOpen] = useState(false)
  const kickRef = useRef<() => void>(() => {})
  const state = useRef({ open: false, openedAt: 0, lens: null as null | { x: number; y: number }, visible: true })

  useEffect(() => {
    const el = host.current
    const cv = canvas.current
    const g = cv?.getContext('2d')
    if (!el || !cv || !g) return
    const still = prefersStill()
    const css = getComputedStyle(el)
    const accent = css.getPropertyValue('--accent').trim() || '#c6ff3d'
    const ground = css.getPropertyValue('--bg').trim() || '#0b0c0e'
    const text = (source.replace(/\s+/g, ' ') + ' ').repeat(4)

    let cols = 0
    let rows = 0
    let light: Float32Array = new Float32Array(0)
    let chars: string[] = []
    let base: string[] = []
    let restore: [number, number][] = []
    let raf = 0
    let tick = 0
    let glitchRow = -1
    let glitchUntil = 0
    let dpr = 1

    // Brightness per cell from the photo; a smooth field stands in when the image cannot be read.
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const sample = () => {
      light = new Float32Array(cols * rows)
      try {
        const off = document.createElement('canvas')
        off.width = cols
        off.height = rows
        const o = off.getContext('2d', { willReadFrequently: true })!
        // cover-fit, like the photo itself
        const r = Math.max(cols / img.naturalWidth, rows / img.naturalHeight)
        const w = img.naturalWidth * r
        const h = img.naturalHeight * r
        o.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h)
        const d = o.getImageData(0, 0, cols, rows).data
        for (let i = 0; i < cols * rows; i++) light[i] = (0.2126 * d[i * 4]! + 0.7152 * d[i * 4 + 1]! + 0.0722 * d[i * 4 + 2]!) / 255
      } catch {
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) light[y * cols + x] = 0.35 + 0.3 * Math.sin(x * 0.17 + y * 0.09) * Math.cos(y * 0.13)
      }
    }
    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = el.clientWidth
      const h = el.clientHeight
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
      cols = Math.ceil(w / CELL_W)
      rows = Math.ceil(h / CELL_H)
      base = Array.from({ length: cols * rows }, (_, i) => text[i % text.length]!)
      chars = base.slice()
      restore = []
      if (img.complete && img.naturalWidth) sample()
      draw(performance.now())
    }

    const draw = (now: number) => {
      const s = state.current
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, cv.width, cv.height)
      if (!light.length) return
      const scan = s.open ? (still ? rows : Math.min(rows, ((now - s.openedAt) / SCAN_MS) * rows)) : 0
      if (!s.open && !s.lens) return
      g.font = `500 ${CELL_H - 3}px 'JetBrains Mono Variable', ui-monospace, monospace`
      g.textBaseline = 'top'
      if (s.open) {
        g.fillStyle = ground
        g.globalAlpha = 0.92
        g.fillRect(0, 0, cols * CELL_W, Math.ceil(scan) * CELL_H)
      }
      g.fillStyle = accent
      for (let y = 0; y < rows; y++) {
        const shift = y === glitchRow && now < glitchUntil ? 6 : 0
        for (let x = 0; x < cols; x++) {
          let a = 0
          if (s.open && y < scan) a = 1
          else if (s.lens) {
            const dx = x * CELL_W + CELL_W / 2 - s.lens.x
            const dy = y * CELL_H + CELL_H / 2 - s.lens.y
            const d = Math.sqrt(dx * dx + dy * dy)
            a = d < LENS ? 1 - Math.pow(d / LENS, 3) : 0
          }
          if (a <= 0.02) continue
          const l = light[y * cols + x]!
          g.globalAlpha = a * (0.12 + l * 0.88)
          g.fillText(chars[y * cols + x]!, x * CELL_W + shift, y * CELL_H)
        }
      }
      // the scan line itself, while the source is opening
      if (s.open && scan < rows) {
        g.globalAlpha = 0.9
        g.fillRect(0, scan * CELL_H, cols * CELL_W, 1.5)
      }
      g.globalAlpha = 1
    }

    const loop = (now: number) => {
      const s = state.current
      const active = s.open || s.lens
      if (!active || !s.visible) {
        raf = 0
        return
      }
      // every ~140 ms a handful of characters re-type, and occasionally one row slips
      if (!still && now - tick > 140) {
        tick = now
        const n = Math.max(2, Math.round(cols * rows * 0.012))
        // characters re-type briefly, then settle back, so the source always stays readable
        restore = restore.filter(([i, until]) => (now < until ? true : ((chars[i] = base[i]!), false)))
        for (let k = 0; k < n; k++) {
          const i = Math.floor(Math.random() * chars.length)
          chars[i] = text[Math.floor(Math.random() * text.length)]!
          restore.push([i, now + 260])
        }
        if (Math.random() < 0.05) {
          glitchRow = Math.floor(Math.random() * rows)
          glitchUntil = now + 90
        }
      }
      draw(now)
      raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop)
    }

    img.onload = () => {
      sample()
      draw(performance.now())
    }
    img.onerror = () => {
      sample()
      draw(performance.now())
    }
    img.src = media.src!

    const ro = new ResizeObserver(layout)
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      state.current.visible = Boolean(e?.isIntersecting)
      if (state.current.visible) kick()
    })
    io.observe(el)

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      state.current.lens = inside && finePointer ? { x: e.clientX - r.left, y: e.clientY - r.top } : null
      if (still) draw(performance.now())
      else kick()
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    kickRef.current = () => (still ? draw(performance.now()) : kick())
    layout()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [media.src, source])

  const toggle = () => {
    const next = !open
    setOpen(next)
    state.current.open = next
    state.current.openedAt = performance.now()
    kickRef.current()
  }

  return (
    <div ref={host} className="v-source">
      <canvas ref={canvas} className="v-source-canvas" aria-hidden="true" />
      <button type="button" className="v-source-btn" aria-pressed={open} onClick={toggle}>
        <span className="v-source-braces" aria-hidden="true">
          {'{ }'}
        </span>
        {open ? 'View photo' : 'View source'}
      </button>
    </div>
  )
}
