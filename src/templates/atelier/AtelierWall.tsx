import { useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'

/**
 * The Atelier wall: every piece of work hung together as printed sheets on one black wall.
 * The camera starts close on the first sheet and pulls back as the section is scrolled, until
 * the whole series is in view. Pictures are printed in one spot ink (duotone); pieces without
 * a picture are set as type-only sheets.
 */

export interface WallPiece {
  title: string
  src: string | null
  aspect: number
  ink: 'blue' | 'orange'
}

/** The wall prints in the template's current inks, read from its custom properties. */
function palette(el: Element) {
  const css = getComputedStyle(el)
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return { blue: v('--blue', '#2b3cff'), orange: v('--orange', '#e8490f'), paper: v('--paper', '#eeede8') }
}
type Palette = ReturnType<typeof palette>

function typeSheet(p: WallPiece, pal: Palette): THREE.Texture {
  const w = 1024
  const h = Math.round(w / p.aspect)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = pal.paper
  g.fillRect(0, 0, w, h)
  g.fillStyle = pal[p.ink]
  g.font = `700 ${Math.round(w * 0.14)}px Poppins, sans-serif`
  g.textBaseline = 'top'
  p.title.split(' ').forEach((word, j) => g.fillText(word, w * 0.06, h * 0.06 + j * w * 0.13))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Row packing: sheets hang in rows of up to four, each row centred on the wall. */
function hang(pieces: WallPiece[]) {
  const H = 1.25
  const gap = 0.32
  const perRow = pieces.length <= 4 ? pieces.length : pieces.length <= 6 ? 3 : 4
  const rows: WallPiece[][] = []
  for (let i = 0; i < pieces.length; i += perRow) rows.push(pieces.slice(i, i + perRow))
  const out: { p: WallPiece; x: number; y: number; w: number; h: number }[] = []
  const totalH = rows.length * H + (rows.length - 1) * gap * 1.4
  rows.forEach((row, r) => {
    const widths = row.map((p) => H * p.aspect)
    const rowW = widths.reduce((a, b) => a + b, 0) + gap * (row.length - 1)
    let x = -rowW / 2
    const y = totalH / 2 - H / 2 - r * (H + gap * 1.4)
    row.forEach((p, k) => {
      const jitter = ((k + r) % 3) * 0.06 - 0.06
      out.push({ p, x: x + widths[k] / 2, y: y + jitter, w: widths[k], h: H })
      x += widths[k] + gap
    })
  })
  const maxW = Math.max(...rows.map((row) => row.reduce((a, p) => a + H * p.aspect, 0) + gap * (row.length - 1)))
  return { sheets: out, width: maxW, height: totalH }
}

export default function AtelierWall({ pieces, progress }: { pieces: WallPiece[]; progress: MutableRefObject<number> }) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || pieces.length === 0) return
    const pal = palette(el)
    const INK = { blue: new THREE.Color(pal.blue), orange: new THREE.Color(pal.orange) }
    const PAPER = new THREE.Color(pal.paper)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60)
    const wall = new THREE.Group()
    scene.add(wall)

    const { sheets, width, height } = hang(pieces)
    const disposables: { dispose: () => void }[] = []
    sheets.forEach(({ p, x, y, w, h }) => {
      const geo = new THREE.PlaneGeometry(w, h)
      const hasImg = Boolean(p.src)
      const map = hasImg ? new THREE.TextureLoader().load(p.src!) : typeSheet(p, pal)
      map.colorSpace = THREE.SRGBColorSpace
      const mat = new THREE.ShaderMaterial({
        uniforms: { map: { value: map }, ink: { value: INK[p.ink] }, paper: { value: PAPER }, duo: { value: hasImg ? 1 : 0 }, aspect: { value: w / h } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 ink; uniform vec3 paper; uniform float duo; varying vec2 vUv;
          void main(){
            vec4 c = texture2D(map, vUv);
            float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
            vec3 printed = mix(ink * 0.92, paper, smoothstep(0.08, 0.92, l));
            gl_FragColor = vec4(mix(c.rgb, printed, duo), 1.0);
            #include <colorspace_fragment>
          }`,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(x, y, 0)
      wall.add(mesh)
      // a paper margin behind each sheet, so it reads as a print, not a screen
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.08, h + 0.08), new THREE.MeshBasicMaterial({ color: PAPER }))
      back.position.set(x, y, -0.005)
      wall.add(back)
      disposables.push(geo, mat, map, back.geometry, back.material as THREE.Material)
    })

    let aspect = 1
    const resize = () => {
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      aspect = el.clientWidth / el.clientHeight
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    const pointer = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5
      pointer.y = e.clientY / window.innerHeight - 0.5
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const first = sheets[0]
    let raf = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    const cam = new THREE.Vector3(first.x, first.y, 1.9)
    const target = new THREE.Vector3()
    function tick() {
      raf = 0
      if (!visible) return
      const vfov = (camera.fov * Math.PI) / 180
      const fitZ = Math.max(height / (2 * Math.tan(vfov / 2)), width / (2 * Math.tan(vfov / 2) * aspect)) * 1.18
      const t = Math.min(1, Math.max(0, progress.current))
      const e = t * t * (3 - 2 * t)
      target.set(first.x * (1 - e), first.y * (1 - e), 1.9 + (fitZ - 1.9) * e)
      cam.lerp(target, 0.09)
      camera.position.set(cam.x + pointer.x * 0.25, cam.y - pointer.y * 0.18, cam.z)
      camera.lookAt(cam.x, cam.y, 0)
      wall.rotation.y = pointer.x * 0.04
      wall.rotation.x = pointer.y * 0.025
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [pieces, progress])

  return <div ref={host} className="a-wall-gl" aria-hidden="true" />
}
