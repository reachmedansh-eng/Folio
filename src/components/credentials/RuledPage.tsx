import { useEffect, useRef, type RefObject } from 'react'

interface Props {
  /** 0 → 1: how much of the account has been filled in */
  progress: number
  /** Every line fills in, used for the moment of success */
  complete: boolean
  /** Areas that must stay clear of writing (the typography on this page). Pass a stable array. */
  keepClear: RefObject<HTMLElement | null>[]
}

interface Word {
  x: number
  w: number
}
interface Line {
  y: number
  words: Word[]
  /** Position in the order lines are written */
  rank: number
  /** 0 → 1 how much of this line is currently written */
  ink: number
}

const SPACING = 30
const MARGIN = 64
/** Share of lines written when every field is complete; the rest arrive on success */
const COVERAGE = 0.6

/** Small deterministic generator so the page reads the same on every visit. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/**
 * The left page of the spread: faint ruled lines that make way for the pointer,
 * and that gradually carry lines of writing as the account takes shape.
 * Plain 2D canvas; idle when nothing changes, static under reduced motion.
 */
export function RuledPage({ progress, complete, keepClear }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const target = useRef({ progress, complete })
  target.current = { progress, complete }
  const kick = useRef<() => void>(() => undefined)

  useEffect(() => {
    kick.current()
  }, [progress, complete])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const interactive = !reduced && finePointer

    let w = 0
    let h = 0
    let lines: Line[] = []
    let clear: DOMRect[] = []
    let raf = 0
    let last = performance.now()
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, presence: 0, target: 0 }

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      w = rect.width
      h = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const rand = seeded(1729)
      const count = Math.floor((h - SPACING) / SPACING)
      const order = Array.from({ length: count }, (_, i) => i).sort(() => rand() - 0.5)
      const previous = lines
      lines = Array.from({ length: count }, (_, i) => {
        const words: Word[] = []
        const end = w - MARGIN - rand() * w * 0.28
        let x = MARGIN
        while (x < end) {
          const len = 14 + rand() * 78
          words.push({ x, w: Math.min(len, end - x) })
          x += len + 9 + rand() * 6
        }
        return { y: SPACING * (i + 1), words, rank: order.indexOf(i), ink: previous[i]?.ink ?? 0 }
      })
      measureClear()
    }

    const measureClear = () => {
      const origin = canvas.getBoundingClientRect()
      clear = keepClear
        .map((r) => r.current?.getBoundingClientRect())
        .filter((r): r is DOMRect => Boolean(r))
        .map((r) => new DOMRect(r.left - origin.left - 28, r.top - origin.top - 22, r.width + 56, r.height + 44))
    }

    const blocked = (x: number, y: number, len: number) =>
      clear.some((r) => y > r.top && y < r.bottom && x + len > r.left && x < r.right)

    const draw = (time: number) => {
      const dt = Math.min(64, time - last)
      last = time
      const { progress: p, complete: done } = target.current
      const written = done ? lines.length : Math.round(lines.length * COVERAGE * Math.min(1, Math.max(0, p)))
      let busy = false

      // Pointer eases in and out so the page never jumps.
      pointer.presence += (pointer.target - pointer.presence) * Math.min(1, dt / 220)
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt / 90)
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt / 90)
      if (Math.abs(pointer.target - pointer.presence) > 0.002) busy = true

      ctx.clearRect(0, 0, w, h)
      const sigma = 150
      const push = 22 * pointer.presence
      const drift = reduced ? -1 : ((time / 1000) * 34) % (h + 400) - 200

      for (const line of lines) {
        const goal = line.rank < written ? 1 : 0
        if (Math.abs(goal - line.ink) > 0.001) {
          const speed = reduced ? 1 : dt / (goal ? 900 : 450)
          line.ink += Math.sign(goal - line.ink) * Math.min(Math.abs(goal - line.ink), speed)
          busy = true
        }

        const offsetAt = (x: number) => {
          if (!interactive || push < 0.05) return 0
          const dx = x - pointer.x
          const dy = line.y - pointer.y
          const g = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))
          return (dy / sigma) * push * g
        }
        const nearness = interactive ? Math.exp(-((line.y - pointer.y) ** 2) / (2 * 170 * 170)) * pointer.presence : 0
        const wave = drift < 0 ? 0 : Math.exp(-(((line.y - drift) / 140) ** 2))

        // The rule
        ctx.beginPath()
        for (let x = 0; x <= w; x += 12) {
          const y = line.y + offsetAt(x)
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = `rgba(255,255,255,${0.065 + 0.05 * nearness + 0.025 * wave})`
        ctx.lineWidth = 1
        ctx.stroke()

        // The writing on it, laid down left to right
        if (line.ink > 0.001) {
          const reach = MARGIN + (w - MARGIN) * line.ink
          ctx.beginPath()
          for (const word of line.words) {
            if (word.x > reach) break
            const len = Math.min(word.w, reach - word.x)
            const y = line.y - 8
            if (blocked(word.x, y, len)) continue
            ctx.moveTo(word.x, y + offsetAt(word.x))
            ctx.lineTo(word.x + len, y + offsetAt(word.x + len))
          }
          ctx.strokeStyle = `rgba(255,255,255,${0.13 + 0.06 * nearness})`
          ctx.lineWidth = 2
          ctx.lineCap = 'round'
          ctx.stroke()
        }
      }

      // Keep animating while something is moving; otherwise rest until the next change.
      const ambient = !reduced && interactive && document.visibilityState === 'visible'
      raf = busy || ambient ? requestAnimationFrame(draw) : 0
    }

    const start = () => {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
    }
    kick.current = start

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      pointer.tx = e.clientX - r.left
      pointer.ty = e.clientY - r.top
      if (pointer.presence < 0.01) {
        pointer.x = pointer.tx
        pointer.y = pointer.ty
      }
      pointer.target = inside ? 1 : 0
      start()
    }
    const onLeave = () => {
      pointer.target = 0
      start()
    }
    const onVisibility = () => document.visibilityState === 'visible' && start()

    const resize = new ResizeObserver(() => {
      build()
      start()
    })
    resize.observe(canvas)
    keepClear.forEach((r) => r.current && resize.observe(r.current))

    if (interactive) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
    }
    document.addEventListener('visibilitychange', onVisibility)
    build()
    start()

    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [keepClear])

  return <canvas ref={canvasRef} className="ruled-page" aria-hidden="true" />
}
