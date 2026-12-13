import type { TemplateId } from '../templates/meta'
import { itemHasContent, sectionHasContent } from './extras'
import { CATEGORY_ORDER, entryTitle, type CategoryKey, type ExtraSection, type FolioContent, type FolioData, type Media, type PortraitStyle } from './model'

/**
 * A Folio document: everything needed to render one student's website.
 *
 * `about`, `content` and `extras` are what the student says; `site` is how they chose to show
 * it. This is the unit the Website Editor edits, My Folio renders, and a future backend stores.
 * Nothing the student writes depends on the template, so switching templates cannot change or
 * lose it.
 */

export interface About {
  name: string
  headline: string
  intro: string
  school: string
  level: string
  location: string
}

/** The colours a student can set. Each template uses the roles that mean something in it. */
export type ColorRole = 'primary' | 'secondary' | 'text' | 'background' | 'surface'

/** The student's choices for one template. Ids refer to that template's curated options. */
export interface TemplateStyle {
  /** A preset palette of this template */
  palette: string
  /** Exact colours entered by the student, laid over the palette */
  colors: Partial<Record<ColorRole, string>>
  font: string
  images: string
  projects: string
  nav: boolean
  /**
   * Section tokens in the student's order: a template section id ("projects") or an optional
   * section ("x:<id>"). null keeps the template's own order, with optional sections after it.
   */
  order: string[] | null
}

export const DEFAULT_STYLE: TemplateStyle = { palette: 'default', colors: {}, font: 'default', images: 'original', projects: 'auto', nav: true, order: null }

export interface SiteSettings {
  /** null until the student picks one; rendering falls back to the first template */
  templateId: TemplateId | null
  /** Kept per template, so trying another template never discards earlier choices */
  styles: Partial<Record<TemplateId, Partial<TemplateStyle>>>
  /** Categories the student has chosen not to show. Their entries are kept. */
  hidden: CategoryKey[]
}

export const DEFAULT_SITE: SiteSettings = { templateId: null, styles: {}, hidden: [] }

export interface FolioDoc {
  about: About
  content: FolioContent
  /** Optional website sections. Not Folio categories; they never add a puzzle piece. */
  extras: ExtraSection[]
  site: SiteSettings
}

export const DEFAULT_TEMPLATE: TemplateId = 'maison'

export const activeTemplate = (site: SiteSettings): TemplateId => site.templateId ?? DEFAULT_TEMPLATE

export const styleFor = (site: SiteSettings, id: TemplateId = activeTemplate(site)): TemplateStyle => ({ ...DEFAULT_STYLE, ...site.styles[id] })

export const withStyle = (site: SiteSettings, patch: Partial<TemplateStyle>, id: TemplateId = activeTemplate(site)): SiteSettings => ({
  ...site,
  styles: { ...site.styles, [id]: { ...site.styles[id], ...patch } },
})

export const extraToken = (id: string) => `x:${id}`

/**
 * What visitors see: hidden categories and hidden optional sections are left out, and entries
 * or items with nothing in them yet are skipped. Stored content is not changed.
 */
export function folioFromDoc(doc: FolioDoc, portrait: Media | null = null, portraitStyle: PortraitStyle = 'photo'): FolioData {
  const out = {
    identity: {
      name: doc.about.name.trim() || 'Your Name',
      headline: doc.about.headline.trim(),
      intro: doc.about.intro.trim(),
      school: doc.about.school.trim(),
      level: doc.about.level.trim(),
      location: doc.about.location.trim(),
      portrait,
      portraitStyle,
    },
    extras: doc.extras.filter((s) => !s.hidden && sectionHasContent(s)).map((s) => ({ ...s, items: s.items.filter(itemHasContent) })),
  } as FolioData
  for (const key of CATEGORY_ORDER) {
    const list = doc.site.hidden.includes(key) ? [] : (doc.content[key] as never[]).filter((e) => entryTitle(key, e))
    ;(out[key] as unknown[]) = list
  }
  return out
}
