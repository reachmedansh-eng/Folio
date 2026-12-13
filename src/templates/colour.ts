/** Small colour maths for the editor's colour system: hex in, hex out. */

export const isHex = (v: string) => /^#?[0-9a-fA-F]{6}$/.test(v.trim()) || /^#?[0-9a-fA-F]{3}$/.test(v.trim())

/** "#abc" / "ABC123" → "#aabbcc"; null when it is not a colour. */
export function normaliseHex(v: string): string | null {
  const s = v.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(s)) return `#${[...s].map((c) => c + c).join('')}`.toLowerCase()
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s}`.toLowerCase()
  return null
}

const rgb = (hex: string) => {
  const h = normaliseHex(hex) ?? '#000000'
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`

/** `t` of `b` mixed into `a` (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)]
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** The candidate that reads best on `bg`; the first one that reaches `min` wins. */
export function readableOn(bg: string, candidates: string[], min = 4.5): string {
  const ok = candidates.find((c) => contrast(c, bg) >= min)
  if (ok) return ok
  return [...candidates, '#ffffff', '#111111'].sort((p, q) => contrast(q, bg) - contrast(p, bg))[0]
}

/** Moves `fg` towards black or white, whichever works, until it reaches `min` against `bg`. */
export function ensureContrast(fg: string, bg: string, min: number): string {
  if (contrast(fg, bg) >= min) return normaliseHex(fg) ?? fg
  const pole = luminance(bg) > 0.4 ? '#000000' : '#ffffff'
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const c = mix(fg, pole, t)
    if (contrast(c, bg) >= min) return c
  }
  return pole
}
