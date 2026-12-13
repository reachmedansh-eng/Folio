import { useEffect, useRef, useState } from 'react'
import { prefersStill, type RenderMode } from '../kit'
import type { CubeScene } from './cubeScene'

/**
 * The 3D System Cube, shown in place of a photo when a student prefers it.
 * Real-time WebGL in full mode; a drawn static cube in thumbnails, when WebGL is missing or
 * lost, and while the 3D code loads. Rendering pauses whenever the cube is off screen or the
 * tab is hidden, and holds a composed still frame under reduced motion.
 */

const hasWebGL = () => {
  try {
    const c = document.createElement('canvas')
    const ctx = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    ctx?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(ctx)
  } catch {
    return false
  }
}

/* ---- Static fallback: the same composition, projected once and drawn as SVG lines ---- */

type V3 = [number, number, number]
const ROT_Y = -0.66
const TILT = 0.43
function project([x, y, z]: V3): [number, number] {
  const cy = Math.cos(ROT_Y)
  const sy = Math.sin(ROT_Y)
  const x1 = x * cy + z * sy
  const z1 = -x * sy + z * cy
  const y1 = y * Math.cos(TILT) - z1 * Math.sin(TILT)
  return [200 + x1 * 92, 200 - y1 * 92]
}
function boxEdges(c: V3, s: V3): string {
  const [cx, cy, cz] = c
  const [w, h, d] = s.map((v) => v / 2) as V3
  const v: V3[] = []
  for (const dx of [-w, w]) for (const dy of [-h, h]) for (const dz of [-d, d]) v.push([cx + dx, cy + dy, cz + dz])
  const pairs = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ]
  return pairs
    .map(([a, b]) => {
      const [x1, y1] = project(v[a]!)
      const [x2, y2] = project(v[b]!)
      return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
    })
    .join('')
}
const STATIC = {
  shell: boxEdges([0, 0, 0], [2.4, 2.4, 2.4]),
  inner: boxEdges([0, 0, 0], [2.31, 2.31, 2.31]),
  lit: [boxEdges([0.05, -0.12, 0.05], [0.95, 0.025, 0.95]), boxEdges([0.1, 0.92, -0.32], [0.24, 0.24, 0.24]), boxEdges([-0.72, -0.2, 0.42], [0.3, 0.3, 0.3]), boxEdges([0.6, -0.72, 0.75], [0.28, 0.28, 0.28])].join(''),
  dark: [boxEdges([-0.08, 0.36, 0.16], [0.6, 0.42, 0.6]), boxEdges([0.66, 0.22, -0.3], [0.48, 0.48, 0.48]), boxEdges([-0.32, -0.78, 0.18], [0.5, 0.5, 0.5])].join(''),
}

export function CubeDrawing() {
  return (
    <svg className="v-cube-svg" viewBox="0 0 400 400" aria-hidden="true">
      <path d={STATIC.inner} className="v-cube-l v-cube-faint" />
      <path d={STATIC.dark} className="v-cube-l v-cube-dim" />
      <path d={STATIC.lit} className="v-cube-l" />
      <path d={STATIC.shell} className="v-cube-l v-cube-glow" />
      <path d={STATIC.shell} className="v-cube-l" />
    </svg>
  )
}

/* ---- Live cube ---- */

export default function SystemCube({ mode }: { mode: RenderMode }) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)
  const [gl] = useState(() => mode === 'full' && hasWebGL())

  useEffect(() => {
    if (!gl) return
    const el = wrap.current
    const cv = canvas.current
    if (!el || !cv) return
    let scene: CubeScene | null = null
    let cancelled = false
    let visible = false
    const still = prefersStill()
    const css = getComputedStyle(el)
    const accent = css.getPropertyValue('--accent').trim() || '#c6ff3d'
    const bg = css.getPropertyValue('--bg').trim() || '#0b0c0e'

    const run = () => {
      if (!scene) return
      if (still) return scene.still()
      if (visible && document.visibilityState === 'visible') scene.start()
      else scene.stop()
    }
    const size = () => scene?.resize(el.clientWidth, el.clientHeight)
    const ro = new ResizeObserver(size)
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting)
      run()
    })
    const onVis = () => run()
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      if (!r.width) return
      const x = ((e.clientX - r.left) / r.width) * 2 - 1
      const y = ((e.clientY - r.top) / r.height) * 2 - 1
      scene?.pointer(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)))
    }
    const onLeave = () => scene?.pointer(null, null)
    const onLost = (e: Event) => {
      e.preventDefault()
      scene?.stop()
      setFailed(true)
    }

    import('./cubeScene')
      .then(({ createCubeScene }) => {
        if (cancelled) return
        scene = createCubeScene(cv, accent, bg)
        size()
        ro.observe(el)
        io.observe(el)
        if (!still) {
          window.addEventListener('pointermove', onMove, { passive: true })
          document.documentElement.addEventListener('pointerleave', onLeave)
        }
        document.addEventListener('visibilitychange', onVis)
        cv.addEventListener('webglcontextlost', onLost)
        run()
        setLive(true)
      })
      .catch(() => !cancelled && setFailed(true))

    return () => {
      cancelled = true
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVis)
      cv.removeEventListener('webglcontextlost', onLost)
      scene?.dispose()
    }
  }, [gl])

  const showCanvas = gl && !failed
  return (
    <div ref={wrap} className="v-cube" data-live={(live && showCanvas) || undefined} role="img" aria-label="An animated 3D cube with a small system working inside it">
      {(!live || !showCanvas) && <CubeDrawing />}
      {showCanvas && <canvas ref={canvas} className="v-cube-canvas" aria-hidden="true" />}
    </div>
  )
}
