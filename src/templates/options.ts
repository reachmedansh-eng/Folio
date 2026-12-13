import type { ExtraKind } from '../folio/extras'
import type { CategoryKey } from '../folio/model'
import type { ColorRole, TemplateStyle } from '../folio/site'
import { contrast, ensureContrast, mix, normaliseHex, readableOn } from './colour'
import { FONTS } from './fonts'
import type { TemplateId } from './meta'

/**
 * What each template lets the Website Editor change, and how.
 *
 * A template declares its colour roles and how they drive its own custom properties, the
 * palettes that suit it, its font selection, its sections, and the layouts it can draw. The
 * editor only ever offers what is declared here, so every template stays itself however far a
 * student customises it.
 */

export type Colors = Record<ColorRole, string>

export interface Choice {
  id: string
  label: string
  note?: string
}

export interface Palette {
  id: string
  label: string
  colors: Partial<Colors>
}

export interface SectionGroup {
  id: string
  label: string
  /** Categories this section draws from; it only appears when one of them has entries */
  cats: CategoryKey[]
}

interface ColorVar {
  name: string
  /** Roles this property is derived from; it is only overridden when one of them changes */
  deps: ColorRole[]
  value: (c: Colors) => string
}

export interface ContrastCheck {
  /** Plain description of what is hard to read */
  label: string
  fg: (c: Colors) => string
  bg: (c: Colors) => string
  min: number
  /** The role "Fix it" adjusts */
  fix: ColorRole
  /** The colour that role is adjusted against */
  against: (c: Colors) => string
}

export interface TemplateOptions {
  roles: { role: ColorRole; label: string; note: string }[]
  /** The first palette is the template's own colours */
  palettes: [Palette & { colors: Colors }, ...Palette[]]
  vars: ColorVar[]
  checks: ContrastCheck[]
  /** Font ids from the library; the first is the template's own */
  fonts: string[]
  /** The face the template's fitted headings were set in, and the property that carries a chosen font */
  fontBase: string
  fontTarget: 'all' | 'titles'
  /** null: the template prints pictures in its own inks and offers no treatment */
  images: Choice[] | null
  /** null: the template composes projects one way */
  projects: Choice[] | null
  /** Name of the in-page navigation the student can show or hide; null when there is none */
  nav: string | null
  /** The template's own sections, in its default order. All can be reordered. */
  sections: SectionGroup[]
  /** Part of the opening that cannot be moved, described for the editor */
  opening: string
  /** Layouts this template draws for each kind of optional section; the first is its default */
  extraLayouts: Record<ExtraKind, string[]>
}

const IMAGES: Choice[] = [
  { id: 'original', label: 'Original colour' },
  { id: 'soft', label: 'Soft', note: 'Colours toned down' },
  { id: 'mono', label: 'Black and white' },
]
const IMAGE_FILTER: Record<string, string> = { soft: 'saturate(0.55)', mono: 'grayscale(1) contrast(1.05)' }

const muted = (c: Colors, on: ColorRole = 'background') => mix(c.text, c[on], 0.32)
const rule = (c: Colors, t = 0.14) => mix(c.background, c.text, t)
const textOnBackground: ContrastCheck = { label: 'Text is hard to read on the background', fg: (c) => c.text, bg: (c) => c.background, min: 4.5, fix: 'text', against: (c) => c.background }

const R = {
  primary: (note: string) => ({ role: 'primary' as const, label: 'Accent colour', note }),
  secondary: (note: string) => ({ role: 'secondary' as const, label: 'Second accent', note }),
  text: (note = 'Headings and reading text') => ({ role: 'text' as const, label: 'Text', note }),
  background: (note = 'The page itself') => ({ role: 'background' as const, label: 'Background', note }),
  surface: (note: string) => ({ role: 'surface' as const, label: 'Panels', note }),
}

export const TEMPLATE_OPTIONS: Record<TemplateId, TemplateOptions> = {
  maison: {
    roles: [R.primary('Years, margin marks and the current link'), R.text(), R.background('The paper'), R.surface('The ink band, the footer and typeset covers')],
    palettes: [
      { id: 'default', label: 'Paper and ink red', colors: { primary: '#9b2b1f', secondary: '#9b2b1f', text: '#1a1210', background: '#f7f2ec', surface: '#1a1210' } },
      { id: 'forest', label: 'Forest', colors: { primary: '#2f5a3f', text: '#141a15', background: '#f3f2ea', surface: '#16231a' } },
      { id: 'oxblood', label: 'Oxblood', colors: { primary: '#7a1f2b', text: '#1b1214', background: '#f4eee8', surface: '#24161a' } },
      { id: 'aubergine', label: 'Aubergine', colors: { primary: '#5b2a6e', text: '#18121b', background: '#f3eff2', surface: '#1f1624' } },
      { id: 'terracotta', label: 'Terracotta', colors: { primary: '#a8431f', text: '#1c140f', background: '#f5ece1', surface: '#2a1a12' } },
      { id: 'graphite', label: 'White and graphite', colors: { primary: '#26282c', text: '#111111', background: '#ffffff', surface: '#111111' } },
      { id: 'night', label: 'Night', colors: { primary: '#e0866f', text: '#f2ebe4', background: '#15110f', surface: '#2a221e' } },
    ],
    vars: [
      { name: '--accent', deps: ['primary'], value: (c) => c.primary },
      { name: '--ink', deps: ['text'], value: (c) => c.text },
      { name: '--ink-2', deps: ['text', 'background'], value: (c) => muted(c) },
      { name: '--paper', deps: ['background'], value: (c) => c.background },
      { name: '--band', deps: ['surface'], value: (c) => c.surface },
      { name: '--on-band', deps: ['surface', 'background', 'text'], value: (c) => readableOn(c.surface, [c.background, c.text, '#ffffff', '#111111']) },
    ],
    checks: [
      textOnBackground,
      { label: 'The accent is hard to read on the paper', fg: (c) => c.primary, bg: (c) => c.background, min: 4.5, fix: 'primary', against: (c) => c.background },
    ],
    fonts: ['instrument-serif', 'cormorant', 'eb-garamond', 'newsreader', 'source-serif', 'literata', 'lora', 'crimson', 'fraunces', 'bitter', 'poppins', 'montserrat'],
    fontBase: 'instrument-serif',
    fontTarget: 'titles',
    images: IMAGES,
    projects: [
      { id: 'auto', label: 'Contents and pages', note: 'A table of contents; the first piece opens as a page' },
      { id: 'full', label: 'Every page open', note: 'Each project shown in full' },
      { id: 'left', label: 'Cover on the left' },
      { id: 'right', label: 'Cover on the right' },
    ],
    nav: 'Top bar',
    sections: [
      { id: 'work', label: 'Projects', cats: ['projects'] },
      { id: 'profile', label: 'Experience and Leadership', cats: ['experiences', 'leadership'] },
      { id: 'notebook', label: 'Interests and Extracurriculars', cats: ['interests', 'extracurriculars'] },
      { id: 'skills', label: 'Skills', cats: ['skills'] },
    ],
    opening: 'Your headline, pictures and name, and the about page with Achievements as margin notes',
    extraLayouts: { media: ['two', 'lead', 'list', 'feature'], record: ['list', 'timeline'], quote: ['stack', 'columns'], text: ['column', 'statement'], links: ['list', 'row'] },
  },
  vertex: {
    roles: [R.primary('Highlighted words, numbers, buttons and the band'), R.text(), R.background('The page'), R.surface('Cards and panels')],
    palettes: [
      { id: 'default', label: 'Lime', colors: { primary: '#c6ff3d', secondary: '#c6ff3d', text: '#f1f2ec', background: '#0b0c0e', surface: '#14161a' } },
      { id: 'violet', label: 'Violet', colors: { primary: '#b9a3ff', text: '#f1f0f5', background: '#0c0b10', surface: '#16141c' } },
      { id: 'teal', label: 'Aqua', colors: { primary: '#5ce1c6', text: '#eef3f1', background: '#0a0d0d', surface: '#131818' } },
      { id: 'crimson', label: 'Coral', colors: { primary: '#ff7a6b', text: '#f4efee', background: '#0e0b0b', surface: '#191414' } },
      { id: 'amber', label: 'Amber', colors: { primary: '#ffc24a', text: '#f3f0e9', background: '#0d0c09', surface: '#18160f' } },
      { id: 'console', label: 'Blue', colors: { primary: '#8fb0ff', text: '#e9edf6', background: '#0a0d14', surface: '#121826' } },
      { id: 'graphite', label: 'Light', colors: { primary: '#2448ff', text: '#0b0c0e', background: '#f3f3ef', surface: '#ffffff' } },
    ],
    vars: [
      { name: '--accent', deps: ['primary'], value: (c) => c.primary },
      { name: '--on-accent', deps: ['primary', 'background'], value: (c) => readableOn(c.primary, [c.background, '#060708', '#ffffff']) },
      { name: '--ink', deps: ['text'], value: (c) => c.text },
      { name: '--ink-2', deps: ['text', 'background'], value: (c) => mix(c.text, c.background, 0.38) },
      { name: '--bg', deps: ['background'], value: (c) => c.background },
      { name: '--bg-2', deps: ['background'], value: (c) => mix(c.background, '#000000', 0.4) },
      { name: '--card', deps: ['surface'], value: (c) => c.surface },
      { name: '--ring', deps: ['text', 'surface'], value: (c) => mix(c.surface, c.text, 0.14) },
      { name: '--line', deps: ['text', 'background'], value: (c) => rule(c, 0.13) },
    ],
    checks: [
      textOnBackground,
      { label: 'The accent is hard to see on the background', fg: (c) => c.primary, bg: (c) => c.background, min: 3, fix: 'primary', against: (c) => c.background },
      { label: 'Text is hard to read on the cards', fg: (c) => c.text, bg: (c) => c.surface, min: 4.5, fix: 'surface', against: (c) => c.text },
    ],
    fonts: ['bricolage', 'space-grotesk', 'inter', 'manrope', 'sora', 'outfit', 'dm-sans', 'jakarta', 'archivo', 'red-hat', 'figtree', 'instrument', 'montserrat', 'poppins'],
    fontBase: 'bricolage',
    fontTarget: 'titles',
    images: IMAGES,
    projects: null,
    nav: null,
    sections: [
      { id: 'projects', label: 'Projects', cats: ['projects'] },
      { id: 'trajectory', label: 'Achievements and your path (experience, leadership, activities)', cats: ['achievements', 'experiences', 'leadership', 'extracurriculars'] },
      { id: 'skills', label: 'Skills', cats: ['skills'] },
      { id: 'outside', label: 'Interests', cats: ['interests'] },
    ],
    opening: 'Your photo, headline, introduction and the about section',
    extraLayouts: { media: ['grid', 'two', 'lead'], record: ['cards', 'list', 'timeline'], quote: ['columns', 'stack'], text: ['column', 'statement'], links: ['row', 'list'] },
  },
  linen: {
    roles: [R.primary('Small marks: the status dot and outcome marks'), R.text(), R.background('The sheet itself'), R.surface('The black band, the menu and the footer')],
    palettes: [
      { id: 'default', label: 'Black and white', colors: { primary: '#050505', secondary: '#050505', text: '#050505', background: '#f5f5f2', surface: '#0a0a0a' } },
      { id: 'blue', label: 'Blue mark', colors: { primary: '#2350e6' } },
      { id: 'green', label: 'Sage', colors: { primary: '#2f6b4a', text: '#0e1410', background: '#f2f3ee', surface: '#14211a' } },
      { id: 'violet', label: 'Violet', colors: { primary: '#6b3fd4', background: '#f4f3f6', surface: '#16121f' } },
      { id: 'warm', label: 'Warm paper', colors: { primary: '#c2410c', text: '#1c1917', background: '#f4efe7', surface: '#1c1917' } },
      { id: 'ink', label: 'Bright white', colors: { primary: '#050505', background: '#ffffff', surface: '#050505' } },
      { id: 'dark', label: 'Dark', colors: { primary: '#f2f2ee', text: '#f2f2ee', background: '#0c0c0c', surface: '#1c1c1c' } },
    ],
    vars: [
      { name: '--accent', deps: ['primary'], value: (c) => c.primary },
      { name: '--ink', deps: ['text'], value: (c) => c.text },
      { name: '--ink-2', deps: ['text', 'background'], value: (c) => muted(c) },
      { name: '--paper', deps: ['background'], value: (c) => c.background },
      { name: '--band', deps: ['surface'], value: (c) => c.surface },
      { name: '--on-band', deps: ['surface', 'background', 'text'], value: (c) => readableOn(c.surface, [c.background, c.text, '#ffffff', '#111111']) },
    ],
    checks: [textOnBackground, { label: 'The accent is hard to see on the background', fg: (c) => c.primary, bg: (c) => c.background, min: 3, fix: 'primary', against: (c) => c.background }],
    fonts: ['syne', 'archivo', 'epilogue', 'space-grotesk', 'manrope', 'dm-sans', 'instrument', 'franklin', 'montserrat', 'poppins', 'inter'],
    fontBase: 'syne',
    fontTarget: 'titles',
    images: IMAGES,
    projects: [
      { id: 'auto', label: 'Balanced tiles', note: 'Two to a row; an odd number opens on one wide tile' },
      { id: 'grid', label: 'Two columns', note: 'Every project the same size' },
      { id: 'list', label: 'One column', note: 'Each project across the full width' },
    ],
    nav: 'Top strip and menu',
    sections: [
      { id: 'projects', label: 'Projects', cats: ['projects'] },
      { id: 'achievements', label: 'Achievements (the black band)', cats: ['achievements'] },
      { id: 'skills', label: 'Skills', cats: ['skills'] },
      { id: 'roles', label: 'The path: Experience, Leadership and Extracurriculars', cats: ['experiences', 'leadership', 'extracurriculars'] },
      { id: 'interests', label: 'Interests', cats: ['interests'] },
    ],
    opening: 'Your photo, name, headline, your name across the page, your counts and the about statement',
    extraLayouts: { media: ['two', 'grid', 'list'], record: ['list', 'cards', 'timeline'], quote: ['stack', 'columns'], text: ['statement', 'column'], links: ['list', 'row'] },
  },
  monarch: {
    roles: [R.primary('Department labels and small marks'), R.secondary('Numerals and detail on the navy band'), R.surface('The navy band, the footer and the cover'), R.text(), R.background('The paper')],
    palettes: [
      { id: 'default', label: 'Ivory, navy and burgundy', colors: { primary: '#7a1f2b', secondary: '#a8894f', surface: '#14213d', text: '#1f2328', background: '#f6f2e9' } },
      { id: 'forest', label: 'Forest', colors: { primary: '#2d5a40', secondary: '#b08d4c', surface: '#13261d', text: '#1c211d', background: '#f4f2ea' } },
      { id: 'plum', label: 'Plum', colors: { primary: '#6b2a5e', secondary: '#b39256', surface: '#221a33', text: '#211c24', background: '#f5f1ec' } },
      { id: 'teal', label: 'Deep teal', colors: { primary: '#165a63', secondary: '#b58f55', surface: '#0f2a33', text: '#1b2224', background: '#f3f2ec' } },
      { id: 'ivory', label: 'Warm ivory', colors: { primary: '#8a2c1f', secondary: '#9a7b3f', surface: '#1f2a3d', text: '#231f1a', background: '#f3ecdc' } },
      { id: 'slate', label: 'White and slate', colors: { primary: '#a51d24', secondary: '#9aa6b5', surface: '#1b2a41', text: '#141619', background: '#ffffff' } },
    ],
    vars: [
      { name: '--accent', deps: ['primary'], value: (c) => c.primary },
      { name: '--gold', deps: ['secondary'], value: (c) => c.secondary },
      { name: '--navy', deps: ['surface'], value: (c) => c.surface },
      { name: '--on-navy', deps: ['surface', 'background'], value: (c) => readableOn(c.surface, [c.background, '#ffffff', '#111111']) },
      { name: '--on-navy-2', deps: ['surface', 'background'], value: (c) => mix(readableOn(c.surface, [c.background, '#ffffff', '#111111']), c.surface, 0.3) },
      { name: '--ink', deps: ['text'], value: (c) => c.text },
      { name: '--ink-2', deps: ['text', 'background'], value: (c) => muted(c) },
      { name: '--paper', deps: ['background'], value: (c) => c.background },
    ],
    checks: [
      textOnBackground,
      { label: 'The labels are hard to read on the paper', fg: (c) => c.primary, bg: (c) => c.background, min: 4.5, fix: 'primary', against: (c) => c.background },
      { label: 'The numerals are hard to see on the navy band', fg: (c) => c.secondary, bg: (c) => c.surface, min: 3, fix: 'secondary', against: (c) => c.surface },
    ],
    fonts: ['newsreader', 'source-serif', 'eb-garamond', 'literata', 'crimson', 'lora', 'cormorant', 'fraunces', 'bitter', 'montserrat', 'inter', 'poppins'],
    fontBase: 'newsreader',
    fontTarget: 'titles',
    images: IMAGES,
    projects: null,
    nav: 'Compact masthead bar',
    sections: [
      { id: 'works', label: 'Projects', cats: ['projects'] },
      { id: 'honours', label: 'Achievements (the navy band)', cats: ['achievements'] },
      { id: 'offices', label: 'Leadership and Experience', cats: ['leadership', 'experiences'] },
      { id: 'competencies', label: 'Skills', cats: ['skills'] },
      { id: 'pursuits', label: 'Interests and Extracurriculars', cats: ['interests', 'extracurriculars'] },
    ],
    opening: 'Your name as the masthead, the cover story with your photo, headline and introduction, and the note about you at the end',
    extraLayouts: { media: ['two', 'list', 'lead'], record: ['list', 'timeline'], quote: ['stack', 'columns'], text: ['column', 'statement'], links: ['list', 'row'] },
  },
  atelier: {
    roles: [R.primary('First ink: pictures and titles'), R.secondary('Second ink: overprints and highlights'), R.surface('Poster paper, and the type on the wall'), R.text('Type printed on the posters'), R.background('The wall behind the posters')],
    palettes: [
      { id: 'default', label: 'Blue and orange', colors: { primary: '#2b3cff', secondary: '#e8490f', surface: '#eeede8', text: '#141414', background: '#0c0c0c' } },
      { id: 'green-pink', label: 'Green and pink', colors: { primary: '#0a7d4f', secondary: '#d92b74' } },
      { id: 'teal-red', label: 'Teal and red', colors: { primary: '#0b7f8c', secondary: '#d8262c' } },
      { id: 'violet-orange', label: 'Violet and orange', colors: { primary: '#6a2bff', secondary: '#e8490f' } },
      { id: 'forest-rust', label: 'Forest and rust', colors: { primary: '#1d6b4f', secondary: '#c2410c', surface: '#efe8d8' } },
      { id: 'navy-wall', label: 'Blue on navy', colors: { primary: '#2b3cff', secondary: '#e8490f', surface: '#f1efe9', background: '#0d1424' } },
      { id: 'cream', label: 'Cream paper', colors: { surface: '#efe8d8' } },
    ],
    vars: [
      { name: '--blue', deps: ['primary'], value: (c) => c.primary },
      { name: '--orange', deps: ['secondary'], value: (c) => c.secondary },
      { name: '--wall', deps: ['background'], value: (c) => c.background },
      { name: '--paper', deps: ['surface'], value: (c) => c.surface },
      { name: '--paper-2', deps: ['surface', 'background'], value: (c) => mix(c.surface, c.background, 0.24) },
      { name: '--ink', deps: ['text'], value: (c) => c.text },
      { name: '--ink-2', deps: ['text', 'surface'], value: (c) => muted(c, 'surface') },
    ],
    checks: [
      { label: 'Type on the posters is hard to read', fg: (c) => c.text, bg: (c) => c.surface, min: 4.5, fix: 'text', against: (c) => c.surface },
      { label: 'Type on the wall is hard to read', fg: (c) => c.surface, bg: (c) => c.background, min: 4.5, fix: 'background', against: (c) => c.surface },
      { label: 'The first ink is hard to see on the paper', fg: (c) => c.primary, bg: (c) => c.surface, min: 3, fix: 'primary', against: (c) => c.surface },
      { label: 'The second ink is hard to see on the paper', fg: (c) => c.secondary, bg: (c) => c.surface, min: 3, fix: 'secondary', against: (c) => c.surface },
    ],
    fonts: ['poppins', 'syne', 'bricolage', 'epilogue', 'space-grotesk', 'sora', 'outfit', 'urbanist', 'archivo', 'red-hat', 'fraunces', 'jakarta', 'montserrat'],
    fontBase: 'poppins',
    fontTarget: 'all',
    images: null,
    projects: [
      { id: 'auto', label: 'Mixed series', note: 'Each poster composed differently' },
      { id: 'crop', label: 'Cropped' },
      { id: 'split', label: 'Split' },
      { id: 'column', label: 'Column' },
    ],
    nav: null,
    sections: [
      { id: 'series', label: 'Projects: the poster series', cats: ['projects'] },
      { id: 'honours', label: 'Achievements', cats: ['achievements'] },
      { id: 'interests', label: 'Interests', cats: ['interests'] },
      { id: 'history', label: 'Experience, Leadership and Extracurriculars', cats: ['experiences', 'leadership', 'extracurriculars'] },
      { id: 'materials', label: 'Skills', cats: ['skills'] },
    ],
    opening: 'The title poster and your introduction',
    extraLayouts: { media: ['lead', 'grid', 'two', 'feature'], record: ['list', 'cards'], quote: ['stack', 'columns'], text: ['statement', 'column'], links: ['row', 'list'] },
  },
}

const pick = <T extends { id: string }>(list: T[] | null, id: string) => list?.find((c) => c.id === id) ?? list?.[0]

/** A stored choice that the template does not offer falls back to its default. */
export function resolveStyle(id: TemplateId, style: TemplateStyle): TemplateStyle {
  const o = TEMPLATE_OPTIONS[id]
  const colors: TemplateStyle['colors'] = {}
  for (const { role } of o.roles) {
    const hex = style.colors?.[role] && normaliseHex(style.colors[role]!)
    if (hex) colors[role] = hex
  }
  return {
    palette: pick(o.palettes, style.palette)!.id,
    colors,
    font: o.fonts.includes(style.font) ? style.font : o.fonts[0],
    images: pick(o.images, style.images)?.id ?? 'original',
    projects: pick(o.projects, style.projects)?.id ?? 'auto',
    nav: o.nav ? style.nav : true,
    order: style.order ?? null,
  }
}

export const defaultColors = (id: TemplateId): Colors => TEMPLATE_OPTIONS[id].palettes[0].colors

/** The colours in effect: the template's own, then the chosen palette, then the student's exact colours. */
export function colorsFor(id: TemplateId, style: TemplateStyle): Colors {
  const o = TEMPLATE_OPTIONS[id]
  const s = resolveStyle(id, style)
  return { ...defaultColors(id), ...pick(o.palettes, s.palette)!.colors, ...s.colors }
}

/** Combinations that would be hard to read, each with the colour that would fix it. */
export function contrastProblems(id: TemplateId, style: TemplateStyle) {
  const c = colorsFor(id, style)
  return TEMPLATE_OPTIONS[id].checks
    .filter((k) => contrast(k.fg(c), k.bg(c)) < k.min)
    .map((k) => ({ label: k.label, role: k.fix, fixed: ensureContrast(c[k.fix], k.against(c), k.min) }))
}

/** The layout a section actually uses in this template. */
export const layoutFor = (id: TemplateId, kind: ExtraKind, layout: string) => {
  const allowed = TEMPLATE_OPTIONS[id].extraLayouts[kind]
  return allowed.includes(layout) ? layout : allowed[0]
}

/**
 * The CSS that applies a student's appearance choices to one rendered template.
 * `scope` is a selector for the host element, which outranks the template's own root rule.
 */
export function styleCss(scope: string, id: TemplateId, style: TemplateStyle): string {
  const o = TEMPLATE_OPTIONS[id]
  const s = resolveStyle(id, style)
  const base = defaultColors(id)
  const c = colorsFor(id, style)
  const changed = new Set((Object.keys(base) as ColorRole[]).filter((r) => c[r] !== base[r]))
  const decl = o.vars.filter((v) => v.deps.some((d) => changed.has(d))).map((v) => `${v.name}:${v.value(c)}`)
  const font = FONTS[s.font]
  if (font && s.font !== o.fonts[0]) decl.push(o.fontTarget === 'titles' ? `--title:${font.family}` : `font-family:${font.family}`)
  const filter = o.images ? IMAGE_FILTER[s.images] : undefined
  return [decl.length && `${scope} .tpl-${id}{${decl.join(';')}}`, filter && `${scope} .tm-media img{filter:${filter}}`].filter(Boolean).join('\n')
}
