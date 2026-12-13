import * as THREE from 'three'

/**
 * The System Cube: a thin luminous enclosure with a small mechanism working inside it.
 * Everything is built from lightweight geometry (box edges, a few dashed rails and translucent
 * faces) and drawn without lights or post-processing. Each moving part keeps its own timeline
 * so the system feels operated rather than looped. Loaded only when a student chooses the cube.
 */

export interface CubeScene {
  /** Starts the render loop (no-op when already running) */
  start(): void
  /** Stops the render loop; the last frame stays on screen */
  stop(): void
  /** Draws one frame at a fixed, composed moment (used for reduced motion) */
  still(): void
  resize(width: number, height: number): void
  /** Pointer position in -1..1 across the canvas, or null when it leaves */
  pointer(x: number | null, y: number | null): void
  dispose(): void
}

interface Part {
  group: THREE.Group
  update: (t: number) => void
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
/** 0→1→0 over a period, holding briefly at each end, so parts move, pause, and return. */
const shuttle = (t: number, period: number, offset = 0) => {
  const p = (((t + offset) % period) + period) % period / period
  if (p < 0.08) return 0
  if (p < 0.46) return ease((p - 0.08) / 0.38)
  if (p < 0.58) return 1
  if (p < 0.96) return 1 - ease((p - 0.58) / 0.38)
  return 0
}

export function createCubeScene(canvas: HTMLCanvasElement, accent: string, background: string): CubeScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)

  const scene = new THREE.Scene()
  const green = new THREE.Color(accent)
  const ground = new THREE.Color(background)
  // Far edges fade toward the page colour, which gives depth without lighting.

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
  const view = new THREE.Vector3(4.6, 3.1, 6.2).normalize()
  const target = new THREE.Vector3(0, -0.05, 0)
  /** Places the camera so the whole enclosure (and its sway) fits the box, whatever its shape. */
  const fit = (aspect: number) => {
    const r = 2.3
    const v = THREE.MathUtils.degToRad(camera.fov) / 2
    const h = Math.atan(Math.tan(v) * aspect)
    const d = Math.max(r / Math.sin(v), r / Math.sin(h)) * 1.04
    camera.position.copy(view).multiplyScalar(d).add(target)
    camera.lookAt(target)
    scene.fog = new THREE.Fog(ground, d - 1.4, d + 3.2)
  }
  fit(1)

  const disposables: { dispose(): void }[] = []
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x)

  const edgeMat = (opacity: number, additive = false) =>
    track(new THREE.LineBasicMaterial({ color: green, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true }))
  const fillMat = (color: THREE.Color, opacity: number) => track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: true }))

  /** A box drawn as hairline edges, a faint face and, for lit parts, a soft additive halo. */
  function box(w: number, h: number, d: number, o: { edge: number; fill: number; lit?: boolean; dark?: boolean }) {
    const g = new THREE.Group()
    const geo = track(new THREE.BoxGeometry(w, h, d))
    const edges = track(new THREE.EdgesGeometry(geo))
    const faceColour = o.dark ? ground.clone().lerp(new THREE.Color('#000000'), 0.4) : green
    g.add(new THREE.Mesh(geo, fillMat(faceColour, o.fill)))
    g.add(new THREE.LineSegments(edges, edgeMat(o.edge)))
    if (o.lit) {
      for (const [s, a] of [[1.012, 0.2]] as const) {
        const halo = new THREE.LineSegments(edges, edgeMat(a, true))
        halo.scale.setScalar(s)
        g.add(halo)
      }
    }
    return g
  }

  /** A straight or dashed rail between two points. */
  function rail(a: [number, number, number], b: [number, number, number], dashed: boolean, opacity: number) {
    const geo = track(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]))
    const mat = dashed
      ? track(new THREE.LineDashedMaterial({ color: green, transparent: true, opacity, dashSize: 0.035, gapSize: 0.06, depthWrite: false, fog: true }))
      : edgeMat(opacity)
    const line = new THREE.Line(geo, mat)
    if (dashed) line.computeLineDistances()
    return line
  }

  const root = new THREE.Group()
  scene.add(root)

  // The enclosure: a thin outer frame, a second frame just inside it, faint glass faces.
  const S = 2.4
  const shell = box(S, S, S, { edge: 0.95, fill: 0.03, lit: true })
  root.add(shell)
  const inner = box(S - 0.09, S - 0.09, S - 0.09, { edge: 0.22, fill: 0 })
  root.add(inner)

  // Fixed structure: a top rail with its carriage track, two dashed verticals, a bottom guide.
  root.add(rail([-0.62, 0.78, -0.32], [0.62, 0.78, -0.32], false, 0.55))
  root.add(rail([-0.62, 0.84, -0.32], [-0.62, 0.72, -0.32], false, 0.55))
  root.add(rail([0.62, 0.84, -0.32], [0.62, 0.72, -0.32], false, 0.55))
  root.add(rail([-0.72, -1.05, 0.42], [-0.72, 0.62, 0.42], true, 0.5))
  root.add(rail([0.12, -1.05, -0.62], [0.12, 1.05, -0.62], true, 0.35))
  root.add(rail([-0.2, -0.86, 0.75], [0.85, -0.86, 0.75], true, 0.35))
  root.add(rail([0.85, -0.86, 0.75], [0.85, -0.86, -0.2], true, 0.35))

  const parts: Part[] = []

  // The platform at the centre turns slowly, like a stage the system works on.
  {
    const g = box(0.95, 0.025, 0.95, { edge: 0.85, fill: 0.12, lit: true })
    g.position.set(0.05, -0.12, 0.05)
    parts.push({ group: g, update: (t) => (g.rotation.y = 0.35 + t * 0.18) })
  }
  // A carriage runs along the top rail and pauses at each end.
  {
    const g = box(0.24, 0.24, 0.24, { edge: 0.95, fill: 0.16, lit: true })
    parts.push({ group: g, update: (t) => g.position.set(-0.5 + shuttle(t, 7.2) * 1.0, 0.92, -0.32) })
  }
  // A dark block above the platform lowers onto it and lifts again.
  {
    const g = box(0.6, 0.42, 0.6, { edge: 0.55, fill: 0.85, dark: true })
    parts.push({ group: g, update: (t) => g.position.set(-0.08, 0.48 - shuttle(t, 9.6, 2.4) * 0.26, 0.16) })
  }
  // A lit cube climbs the dashed vertical on the left.
  {
    const g = box(0.3, 0.3, 0.3, { edge: 0.95, fill: 0.14, lit: true })
    parts.push({ group: g, update: (t) => g.position.set(-0.72, -0.62 + shuttle(t, 6.4, 1.1) * 0.95, 0.42) })
  }
  // A dark cube on the right turns on its own axis.
  {
    const g = box(0.48, 0.48, 0.48, { edge: 0.5, fill: 0.85, dark: true })
    g.position.set(0.66, 0.22, -0.3)
    parts.push({ group: g, update: (t) => ((g.rotation.y = t * 0.32), (g.rotation.x = Math.sin(t * 0.21) * 0.12)) })
  }
  // A lit cube travels the bottom guide: along, then back towards the rear.
  {
    const g = box(0.28, 0.28, 0.28, { edge: 0.95, fill: 0.14, lit: true })
    parts.push({
      group: g,
      update: (t) => {
        const p = ((t / 10) % 1 + 1) % 1
        // four legs of a rectangle, each eased, with the cube resting on the bottom guide
        const leg = Math.floor(p * 4)
        const k = ease((p * 4) % 1)
        const pts: [number, number][] = [
          [-0.2, 0.75],
          [0.85, 0.75],
          [0.85, -0.2],
          [0.4, -0.2],
        ]
        const a = pts[leg]!
        const b = pts[(leg + 1) % 4]!
        g.position.set(a[0] + (b[0] - a[0]) * k, -0.72, a[1] + (b[1] - a[1]) * k)
      },
    })
  }
  // A dark cube rests low on the left and drifts a little.
  {
    const g = box(0.5, 0.5, 0.5, { edge: 0.45, fill: 0.85, dark: true })
    parts.push({ group: g, update: (t) => g.position.set(-0.32 + Math.sin(t * 0.33) * 0.06, -0.78, 0.18) })
  }
  for (const p of parts) root.add(p.group)

  // Motion of the whole: a slow sway, nudged toward the pointer and eased back.
  const aim = { x: 0, y: 0 }
  const look = { x: 0, y: 0 }
  const base = -0.66

  let raf = 0
  let running = false
  const clock = new THREE.Clock()
  let elapsed = 1.5

  function frame(t: number, settle = false) {
    for (const p of parts) p.update(t)
    if (settle) {
      look.x = aim.x
      look.y = aim.y
    } else {
      look.x += (aim.x - look.x) * 0.06
      look.y += (aim.y - look.y) * 0.06
    }
    root.rotation.y = base + Math.sin(t * 0.12) * 0.1 + look.x * 0.22
    root.rotation.x = look.y * 0.1
    renderer.render(scene, camera)
  }

  function loop() {
    if (!running) return
    elapsed += Math.min(clock.getDelta(), 0.05)
    frame(elapsed)
    raf = requestAnimationFrame(loop)
  }

  return {
    start() {
      if (running) return
      running = true
      clock.getDelta()
      raf = requestAnimationFrame(loop)
    },
    stop() {
      running = false
      cancelAnimationFrame(raf)
    },
    still() {
      aim.x = aim.y = 0
      frame(3.2, true)
    },
    resize(width, height) {
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      fit(width / height)
      camera.updateProjectionMatrix()
      if (!running) frame(elapsed, true)
    },
    pointer(x, y) {
      aim.x = x ?? 0
      aim.y = y ?? 0
    },
    dispose() {
      running = false
      cancelAnimationFrame(raf)
      for (const d of disposables) d.dispose()
      renderer.dispose()
    },
  }
}
