/**
 * Folio's font library. Every family is self-hosted and loaded only when it is needed: when a
 * website uses it, or when the editor shows it in the font list. Each template offers its own
 * curated selection (see templates/options); students pick from a list and never configure a font.
 */

export interface FontInfo {
  id: string
  label: string
  /** CSS font-family value */
  family: string
  /** Shown beside the preview so the choice is easy to understand */
  tone: string
  load: () => Promise<unknown>
}

const sans = (name: string) => `'${name}', 'Poppins', sans-serif`
const serif = (name: string) => `'${name}', Georgia, serif`

/** Poppins and Montserrat are Folio's own faces and are always loaded with the template host. */
const ready = () => Promise.resolve()

export const FONTS: Record<string, FontInfo> = {
  poppins: { id: 'poppins', label: 'Poppins', family: "'Poppins', sans-serif", tone: 'Friendly geometric', load: ready },
  montserrat: { id: 'montserrat', label: 'Montserrat', family: "'Montserrat', sans-serif", tone: 'Confident geometric', load: ready },
  inter: { id: 'inter', label: 'Inter', family: sans('Inter Variable'), tone: 'Clear and neutral', load: () => import('@fontsource-variable/inter/index.css') },
  'space-grotesk': { id: 'space-grotesk', label: 'Space Grotesk', family: sans('Space Grotesk Variable'), tone: 'Technical with character', load: () => import('@fontsource-variable/space-grotesk/index.css') },
  manrope: { id: 'manrope', label: 'Manrope', family: sans('Manrope Variable'), tone: 'Modern and even', load: () => import('@fontsource-variable/manrope/index.css') },
  sora: { id: 'sora', label: 'Sora', family: sans('Sora Variable'), tone: 'Wide and digital', load: () => import('@fontsource-variable/sora/index.css') },
  'dm-sans': { id: 'dm-sans', label: 'DM Sans', family: sans('DM Sans Variable'), tone: 'Compact and tidy', load: () => import('@fontsource-variable/dm-sans/index.css') },
  outfit: { id: 'outfit', label: 'Outfit', family: sans('Outfit Variable'), tone: 'Round and light', load: () => import('@fontsource-variable/outfit/index.css') },
  jakarta: { id: 'jakarta', label: 'Plus Jakarta Sans', family: sans('Plus Jakarta Sans Variable'), tone: 'Polished and open', load: () => import('@fontsource-variable/plus-jakarta-sans/index.css') },
  'work-sans': { id: 'work-sans', label: 'Work Sans', family: sans('Work Sans Variable'), tone: 'Plain and practical', load: () => import('@fontsource-variable/work-sans/index.css') },
  archivo: { id: 'archivo', label: 'Archivo', family: sans('Archivo Variable'), tone: 'Strong grotesque', load: () => import('@fontsource-variable/archivo/index.css') },
  syne: { id: 'syne', label: 'Syne', family: sans('Syne Variable'), tone: 'Expressive and unusual', load: () => import('@fontsource-variable/syne/index.css') },
  bricolage: { id: 'bricolage', label: 'Bricolage Grotesque', family: sans('Bricolage Grotesque Variable'), tone: 'Quirky and warm', load: () => import('@fontsource-variable/bricolage-grotesque/index.css') },
  'red-hat': { id: 'red-hat', label: 'Red Hat Display', family: sans('Red Hat Display Variable'), tone: 'Crisp and engineered', load: () => import('@fontsource-variable/red-hat-display/index.css') },
  figtree: { id: 'figtree', label: 'Figtree', family: sans('Figtree Variable'), tone: 'Simple and approachable', load: () => import('@fontsource-variable/figtree/index.css') },
  urbanist: { id: 'urbanist', label: 'Urbanist', family: sans('Urbanist Variable'), tone: 'Slim and stylish', load: () => import('@fontsource-variable/urbanist/index.css') },
  epilogue: { id: 'epilogue', label: 'Epilogue', family: sans('Epilogue Variable'), tone: 'Bold with an edge', load: () => import('@fontsource-variable/epilogue/index.css') },
  franklin: { id: 'franklin', label: 'Libre Franklin', family: sans('Libre Franklin Variable'), tone: 'Classic news sans', load: () => import('@fontsource-variable/libre-franklin/index.css') },
  instrument: { id: 'instrument', label: 'Instrument Sans', family: sans('Instrument Sans Variable'), tone: 'Precise and contemporary', load: () => import('@fontsource-variable/instrument-sans/index.css') },
  'jetbrains-mono': { id: 'jetbrains-mono', label: 'JetBrains Mono', family: "'JetBrains Mono Variable', ui-monospace, monospace", tone: 'Monospaced, like code', load: () => import('@fontsource-variable/jetbrains-mono/index.css') },
  fraunces: { id: 'fraunces', label: 'Fraunces', family: serif('Fraunces Variable'), tone: 'Soft, characterful serif', load: () => import('@fontsource-variable/fraunces/index.css') },
  newsreader: { id: 'newsreader', label: 'Newsreader', family: serif('Newsreader Variable'), tone: 'Newspaper serif', load: () => import('@fontsource-variable/newsreader/index.css') },
  lora: { id: 'lora', label: 'Lora', family: serif('Lora Variable'), tone: 'Calm, bookish serif', load: () => import('@fontsource-variable/lora/index.css') },
  'source-serif': { id: 'source-serif', label: 'Source Serif', family: serif('Source Serif 4 Variable'), tone: 'Steady reading serif', load: () => import('@fontsource-variable/source-serif-4/index.css') },
  'instrument-serif': { id: 'instrument-serif', label: 'Instrument Serif', family: serif('Instrument Serif'), tone: 'Narrow and literary', load: () => Promise.all([import('@fontsource/instrument-serif/400.css'), import('@fontsource/instrument-serif/400-italic.css')]) },
  cormorant: { id: 'cormorant', label: 'Cormorant Garamond', family: serif('Cormorant Garamond Variable'), tone: 'Elegant and fine', load: () => import('@fontsource-variable/cormorant-garamond/index.css') },
  'eb-garamond': { id: 'eb-garamond', label: 'EB Garamond', family: serif('EB Garamond Variable'), tone: 'Traditional book serif', load: () => import('@fontsource-variable/eb-garamond/index.css') },
  literata: { id: 'literata', label: 'Literata', family: serif('Literata Variable'), tone: 'Literary and sturdy', load: () => import('@fontsource-variable/literata/index.css') },
  crimson: { id: 'crimson', label: 'Crimson Pro', family: serif('Crimson Pro Variable'), tone: 'Scholarly serif', load: () => import('@fontsource-variable/crimson-pro/index.css') },
  bitter: { id: 'bitter', label: 'Bitter', family: serif('Bitter Variable'), tone: 'Sturdy slab serif', load: () => import('@fontsource-variable/bitter/index.css') },
}

const loaded = new Map<string, Promise<unknown>>()

/** Loads a family once and resolves when the browser can draw with it. */
export function loadFont(id: string): Promise<unknown> {
  const font = FONTS[id]
  if (!font) return Promise.resolve()
  if (!loaded.has(id))
    loaded.set(
      id,
      font
        .load()
        .then(() => document.fonts?.load(`700 32px ${font.family}`))
        .catch(() => undefined),
    )
  return loaded.get(id)!
}

/**
 * How much room a family needs compared with Poppins, which every template's fitted headings
 * were set in (or Montserrat, for a template whose titles use it). Wider faces are scaled down and narrower ones up, so a name still fills its line
 * without overflowing. Measured in the browser once the font has loaded.
 */
export function fitFactor(id: string, baseId = 'poppins'): number {
  const font = FONTS[id]
  const baseFont = FONTS[baseId]
  if (!font || !baseFont || id === baseId || typeof document === 'undefined') return 1
  const g = document.createElement('canvas').getContext('2d')
  if (!g) return 1
  const sample = 'Hamburgefonstiv Alexandra Montgomery'
  g.font = `700 100px ${baseFont.family}`
  const base = g.measureText(sample).width
  g.font = `700 100px ${font.family}`
  const width = g.measureText(sample).width
  if (!base || !width) return 1
  return Math.min(1.3, Math.max(0.6, Number((base / width).toFixed(3)))) * 0.98
}
