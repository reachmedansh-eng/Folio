/**
 * Folio data — the single source of truth for a student's portfolio content.
 *
 * Presentation-free by design: templates read this shape, the Dashboard and future editor
 * write it, the future AI sync fills it, and publishing serialises it. Nothing here knows
 * how a Folio looks.
 *
 * Every category is an ordered list holding 0–5 entries. Five is a hard limit, enforced by
 * `canAdd` / `addEntry` so no caller can create a sixth.
 */

export const MAX_ENTRIES = 5

export type CategoryKey = 'achievements' | 'projects' | 'skills' | 'leadership' | 'experiences' | 'interests' | 'extracurriculars'

/** Fixed order of the seven categories across the whole product. */
export const CATEGORY_ORDER: CategoryKey[] = ['achievements', 'projects', 'skills', 'leadership', 'experiences', 'interests', 'extracurriculars']

export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  achievements: 'Achievements',
  projects: 'Projects',
  skills: 'Skills',
  leadership: 'Leadership',
  experiences: 'Experiences',
  interests: 'Interests',
  extracurriculars: 'Extracurriculars',
}

/** Replaceable media. `src: null` means “no file yet”; templates render their own placeholder. */
export interface Media {
  src: string | null
  alt: string
  /** width / height, so placeholders and future files hold the same shape */
  aspect?: number
}

interface EntryBase {
  id: string
  /** Free-form extra detail that doesn't fit the structured fields */
  supporting?: string
}

export interface Project extends EntryBase {
  title: string
  description: string
  media: Media | null
  date: string
  link: string
  technologies: string[]
  category: string
}

export interface Achievement extends EntryBase {
  title: string
  description: string
  date: string
  organisation: string
  link: string
  media: Media | null
}

export interface Skill extends EntryBase {
  name: string
  context: string
  area: string
}

export interface Leadership extends EntryBase {
  role: string
  organisation: string
  timeframe: string
  description: string
  contribution: string
}

export interface Experience extends EntryBase {
  role: string
  organisation: string
  timeframe: string
  description: string
  contribution: string
}

export interface Interest extends EntryBase {
  name: string
  description: string
  media: Media | null
}

export interface Extracurricular extends EntryBase {
  activity: string
  role: string
  timeframe: string
  description: string
  contribution: string
}

/* ---------------- Optional website sections ----------------
 * Extra modules a student may add to their website (a gallery, certifications, contact…).
 * They are website content, not Folio categories: they never create a puzzle piece and they
 * sit outside the seven category lists.
 */

export type ExtraType = 'gallery' | 'creations' | 'featured' | 'certifications' | 'awards' | 'courses' | 'publications' | 'volunteering' | 'learning' | 'testimonials' | 'text' | 'links' | 'contact'

export interface ExtraItem {
  id: string
  title: string
  text: string
  /** Issuer, organisation, or the person quoted */
  meta: string
  date: string
  link: string
  media: Media | null
}

export interface ExtraSection {
  id: string
  type: ExtraType
  title: string
  /** A layout the current template offers for this kind of section, or 'auto' for its default */
  layout: string
  /** Body text, for sections that have one (custom text, contact) */
  text: string
  hidden: boolean
  items: ExtraItem[]
}

export const MAX_EXTRA_SECTIONS = 10
export const MAX_EXTRA_ITEMS = 8

export interface EntryMap {
  achievements: Achievement
  projects: Project
  skills: Skill
  leadership: Leadership
  experiences: Experience
  interests: Interest
  extracurriculars: Extracurricular
}

export interface Identity {
  name: string
  headline: string
  intro: string
  school: string
  level: string
  location: string
  portrait: Media | null
  /** How templates that support it picture the student: their photo, or the 3D System Cube. Defaults to the photo. */
  portraitStyle?: PortraitStyle
}

export type PortraitStyle = 'photo' | 'cube'

export type FolioData = { identity: Identity; extras: ExtraSection[] } & { [K in CategoryKey]: EntryMap[K][] }

/* ---------------- Guards and helpers ---------------- */

export const canAdd = (folio: FolioData, key: CategoryKey) => folio[key].length < MAX_ENTRIES

/** Returns a new Folio with the entry appended, or the same Folio when the category is full. */
export function addEntry<K extends CategoryKey>(folio: FolioData, key: K, entry: EntryMap[K]): FolioData {
  if (!canAdd(folio, key)) return folio
  return { ...folio, [key]: [...folio[key], entry] }
}

/** Trims any list that arrives over the limit (e.g. from an import or future AI sync). */
export function normalise(folio: FolioData): FolioData {
  const out = { ...folio }
  for (const key of CATEGORY_ORDER) (out[key] as unknown[]) = folio[key].slice(0, MAX_ENTRIES)
  return out
}

/** Categories that actually have content, in canonical order. */
export const presentCategories = (folio: FolioData) => CATEGORY_ORDER.filter((k) => folio[k].length > 0)

export const totalEntries = (folio: FolioData) => CATEGORY_ORDER.reduce((n, k) => n + folio[k].length, 0)

export const emptyFolio = (identity: Identity): FolioData => ({
  identity,
  extras: [],
  achievements: [],
  projects: [],
  skills: [],
  leadership: [],
  experiences: [],
  interests: [],
  extracurriculars: [],
})

/* ---------------- Editing helpers (pure; used by the Website Editor) ---------------- */

/** The seven category lists on their own, without identity. */
export type FolioContent = { [K in CategoryKey]: EntryMap[K][] }

export const emptyContent = (): FolioContent => ({ achievements: [], projects: [], skills: [], leadership: [], experiences: [], interests: [], extracurriculars: [] })

/** The field that names an entry in each category. */
export const TITLE_FIELD: { [K in CategoryKey]: keyof EntryMap[K] & string } = {
  achievements: 'title',
  projects: 'title',
  skills: 'name',
  leadership: 'role',
  experiences: 'role',
  interests: 'name',
  extracurriculars: 'activity',
}

export const entryTitle = <K extends CategoryKey>(key: K, entry: EntryMap[K]) => String(entry[TITLE_FIELD[key]] ?? '').trim()

/** A new, empty entry for a category. Created only when the student asks for one. */
export function blankEntry<K extends CategoryKey>(key: K): EntryMap[K] {
  const id = crypto.randomUUID()
  const blanks: { [C in CategoryKey]: () => EntryMap[C] } = {
    achievements: () => ({ id, title: '', description: '', date: '', organisation: '', link: '', media: null, supporting: '' }),
    projects: () => ({ id, title: '', description: '', media: null, date: '', link: '', technologies: [], category: '', supporting: '' }),
    skills: () => ({ id, name: '', context: '', area: '', supporting: '' }),
    leadership: () => ({ id, role: '', organisation: '', timeframe: '', description: '', contribution: '', supporting: '' }),
    experiences: () => ({ id, role: '', organisation: '', timeframe: '', description: '', contribution: '', supporting: '' }),
    interests: () => ({ id, name: '', description: '', media: null, supporting: '' }),
    extracurriculars: () => ({ id, activity: '', role: '', timeframe: '', description: '', contribution: '', supporting: '' }),
  }
  return blanks[key]()
}

type Lists = { [K in CategoryKey]: EntryMap[K][] }

/** Appends an entry; returns the same object when the category already holds five. */
export function appendEntry<T extends Lists, K extends CategoryKey>(content: T, key: K, entry: EntryMap[K]): T {
  if (content[key].length >= MAX_ENTRIES) return content
  return { ...content, [key]: [...content[key], entry] }
}

/** Replaces one entry by id. Every other entry is left untouched. */
export function replaceEntry<T extends Lists, K extends CategoryKey>(content: T, key: K, entry: EntryMap[K]): T {
  return { ...content, [key]: content[key].map((e) => (e.id === entry.id ? entry : e)) }
}

/** Removes one entry by id. Every other entry is left untouched. */
export function removeEntry<T extends Lists>(content: T, key: CategoryKey, id: string): T {
  return { ...content, [key]: (content[key] as { id: string }[]).filter((e) => e.id !== id) }
}

/** Moves one entry up (-1) or down (+1) within its category. */
export function moveEntry<T extends Lists>(content: T, key: CategoryKey, id: string, by: -1 | 1): T {
  const list = [...(content[key] as { id: string }[])]
  const from = list.findIndex((e) => e.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= list.length) return content
  ;[list[from], list[to]] = [list[to], list[from]]
  return { ...content, [key]: list }
}

/** Hard guarantee: no category ever holds more than five entries. */
export function clampContent<T extends Lists>(content: T): T {
  let out = content
  for (const key of CATEGORY_ORDER) if (content[key].length > MAX_ENTRIES) out = { ...out, [key]: content[key].slice(0, MAX_ENTRIES) }
  return out
}
