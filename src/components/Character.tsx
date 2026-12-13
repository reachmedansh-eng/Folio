import { appPath } from '../lib/appPath'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { INTRO_GREY, PIECES, SCENES, SCENE_FOR_PIECE, type PieceKey } from '../data/scenes'

const src = (key: PieceKey) => appPath(`/brand/pieces/${key}.png`)
const mask = (key: PieceKey): CSSProperties => ({
  WebkitMaskImage: `url(${src(key)})`,
  maskImage: `url(${src(key)})`,
})

/** Source layers are 660 × 1068; the hit map is a scaled copy used for hover and click. */
const MAP_W = 132
const MAP_H = 214

const LABEL: Record<PieceKey, string> = Object.fromEntries(
  PIECES.map((p) => [p, SCENES[SCENE_FOR_PIECE[p]].title]),
) as Record<PieceKey, string>

const ACCENT: Record<PieceKey, string> = Object.fromEntries(
  PIECES.map((p) => [p, SCENES[SCENE_FOR_PIECE[p]].accent!]),
) as Record<PieceKey, string>

interface Props {
  onSelect: (sceneIndex: number) => void
}

/**
 * The official Folio icon, rendered as its seven original piece layers.
 * Pieces never move; only their tint changes, so the mark always reads as one figure.
 */
export function Character({ onSelect }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const hitMap = useRef<Uint8Array | null>(null)
  const [hover, setHover] = useState<PieceKey | null>(null)
  const [tip, setTip] = useState({ x: 0, y: 0 })

  // Build a small lookup of which piece owns each point of the figure.
  useEffect(() => {
    let cancelled = false
    const map = new Uint8Array(MAP_W * MAP_H)
    const canvas = document.createElement('canvas')
    canvas.width = MAP_W
    canvas.height = MAP_H
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    Promise.all(
      PIECES.map(
        (key) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image()
            img.onload = () => resolve(img)
            img.onerror = reject
            img.src = src(key)
          }),
      ),
    )
      .then((imgs) => {
        imgs.forEach((img, i) => {
          ctx.clearRect(0, 0, MAP_W, MAP_H)
          ctx.drawImage(img, 0, 0, MAP_W, MAP_H)
          const data = ctx.getImageData(0, 0, MAP_W, MAP_H).data
          for (let p = 0; p < map.length; p++) if (data[p * 4 + 3] > 110) map[p] = i + 1
        })
        if (!cancelled) hitMap.current = map
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const pieceAt = (clientX: number, clientY: number): PieceKey | null => {
    const el = root.current
    const map = hitMap.current
    if (!el || !map) return null
    const r = el.getBoundingClientRect()
    const x = Math.floor(((clientX - r.left) / r.width) * MAP_W)
    const y = Math.floor(((clientY - r.top) / r.height) * MAP_H)
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return null
    const v = map[y * MAP_W + x]
    return v ? PIECES[v - 1] : null
  }

  return (
    <div
      ref={root}
      className="character"
      data-character
      style={{ cursor: hover ? 'pointer' : 'default' }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const next = pieceAt(e.clientX, e.clientY)
        if (next !== hover) setHover(next)
        const r = root.current!.getBoundingClientRect()
        setTip({ x: e.clientX - r.left, y: e.clientY - r.top })
      }}
      onPointerLeave={() => setHover(null)}
      onClick={(e) => {
        const key = pieceAt(e.clientX, e.clientY)
        if (key) onSelect(SCENE_FOR_PIECE[key])
      }}
      aria-hidden="true"
    >
      {/* Soft accent light behind the active piece */}
      {PIECES.map((key) => (
        <div key={`glow-${key}`} className="piece-glow" data-glow={key}>
          <span style={{ ...mask(key), backgroundColor: ACCENT[key] }} />
        </div>
      ))}

      {PIECES.map((key) => (
        <div key={key} className="piece" data-piece={key}>
          <img src={src(key)} alt="" draggable={false} width={660} height={1068} />
          <span className="piece-hover" style={{ ...mask(key), backgroundColor: ACCENT[key], opacity: hover === key ? 0.42 : 0 }} />
          {/* The mortarboard is first singled out in grey (scene 02) before taking its accent */}
          <span
            className="piece-tint"
            data-tint={key}
            style={{ ...mask(key), backgroundColor: key === 'cap' ? INTRO_GREY : ACCENT[key] }}
          />
        </div>
      ))}

      <span className="piece-tip" data-visible={hover ? 'true' : 'false'} style={{ transform: `translate(${tip.x + 18}px, ${tip.y + 16}px)` }}>
        {hover ? LABEL[hover] : ''}
      </span>
    </div>
  )
}
