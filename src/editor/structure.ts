import { extraInfo, itemHasContent, removeSection, duplicateSection, patchSection, sectionHasContent } from '../folio/extras'
import { CATEGORY_LABEL, CATEGORY_ORDER, entryTitle, type CategoryKey, type ExtraSection } from '../folio/model'
import { activeTemplate, extraToken, styleFor, withStyle, type FolioDoc } from '../folio/site'
import { TEMPLATE_OPTIONS } from '../templates/options'

/**
 * The page as the editor sees it: a fixed opening, an ordered list of sections, a fixed close.
 *
 * A section is either one of the current template's own sections (which present the seven
 * Folio categories, sometimes two or three together) or an optional section the student
 * added. Every edit here changes order, visibility or membership of that list. Nothing is
 * ever placed by coordinates.
 */

export interface PageSection {
  /** Template section id, or "x:<id>" for an optional section */
  token: string
  id: string
  kind: 'core' | 'extra'
  label: string
  /** What it currently holds, in a few words */
  detail: string
  cats: CategoryKey[]
  extra?: ExtraSection
  hidden: boolean
  /** Nothing to show yet, so it is not on the website */
  empty: boolean
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function pageSections(doc: FolioDoc): PageSection[] {
  const template = activeTemplate(doc.site)
  const options = TEMPLATE_OPTIONS[template]
  const order = styleFor(doc.site, template).order ?? []

  const core: PageSection[] = options.sections.map((s) => {
    const n = s.cats.reduce((sum, c) => sum + doc.content[c].filter((e) => entryTitle(c, e as never)).length, 0)
    return {
      token: s.id,
      id: s.id,
      kind: 'core',
      label: s.label,
      detail: n ? count(n, 'entry', 'entries') : 'No entries yet',
      cats: s.cats,
      hidden: s.cats.every((c) => doc.site.hidden.includes(c)),
      empty: n === 0,
    }
  })
  const extras: PageSection[] = doc.extras.map((x) => {
    const info = extraInfo(x.type)
    const n = x.items.filter(itemHasContent).length
    return {
      token: extraToken(x.id),
      id: extraToken(x.id),
      kind: 'extra',
      label: x.title.trim() || info.label,
      detail: info.kind === 'text' ? info.label : `${info.label} · ${count(n, info.item)}`,
      cats: [],
      extra: x,
      hidden: x.hidden,
      empty: !sectionHasContent(x),
    }
  })
  const all = [...core, ...extras]
  const at = (token: string) => (order.indexOf(token) < 0 ? order.length + all.findIndex((s) => s.token === token) : order.indexOf(token))
  return all.sort((a, b) => at(a.token) - at(b.token))
}

/** Sections that are actually drawn on the website right now. */
export const shownSections = (doc: FolioDoc) => pageSections(doc).filter((s) => !s.hidden && !s.empty)

export const setOrder = (doc: FolioDoc, tokens: string[]): FolioDoc => ({ ...doc, site: withStyle(doc.site, { order: tokens }) })

/**
 * Applies a new order of the sections on the website. Sections that are not drawn (hidden or
 * still empty) keep their place after whichever section they followed before.
 */
export function reorderShown(doc: FolioDoc, shown: string[]): FolioDoc {
  const before = pageSections(doc).map((s) => s.token)
  const out = [...shown]
  before.forEach((token, i) => {
    if (out.includes(token)) return
    const prev = before.slice(0, i).reverse().find((t) => out.includes(t))
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, token)
  })
  return setOrder(doc, out)
}

/** Moves a section one place up or down among the sections on the website. */
export function nudgeSection(doc: FolioDoc, token: string, by: -1 | 1): FolioDoc {
  const shown = shownSections(doc).map((s) => s.token)
  const from = shown.indexOf(token)
  const to = from + by
  if (from < 0 || to < 0 || to >= shown.length) return doc
  ;[shown[from], shown[to]] = [shown[to], shown[from]]
  return reorderShown(doc, shown)
}

export function setSectionHidden(doc: FolioDoc, section: PageSection, hidden: boolean): FolioDoc {
  if (section.extra) return { ...doc, extras: patchSection(doc.extras, section.extra.id, { hidden }) }
  const rest = doc.site.hidden.filter((c) => !section.cats.includes(c))
  return { ...doc, site: { ...doc.site, hidden: hidden ? [...rest, ...section.cats] : rest } }
}

/** Removes an optional section. Template sections cannot be deleted, only hidden. */
export function deleteSection(doc: FolioDoc, section: PageSection): FolioDoc {
  if (!section.extra) return doc
  const order = styleFor(doc.site).order
  const next = { ...doc, extras: removeSection(doc.extras, section.extra.id) }
  return order ? setOrder(next, order.filter((t) => t !== section.token)) : next
}

/** Copies an optional section and places the copy directly after it. */
export function copySection(doc: FolioDoc, section: PageSection): { doc: FolioDoc; copy: ExtraSection | null } {
  if (!section.extra) return { doc, copy: null }
  const { extras, copy } = duplicateSection(doc.extras, section.extra.id)
  if (!copy) return { doc, copy: null }
  const tokens = pageSections(doc).map((s) => s.token)
  tokens.splice(tokens.indexOf(section.token) + 1, 0, extraToken(copy.id))
  return { doc: setOrder({ ...doc, extras }, tokens), copy }
}

/** Where an id found on the website belongs: a category entry, or an item in an optional section. */
export function locate(doc: FolioDoc, id: string): { category: CategoryKey } | { section: ExtraSection } | null {
  for (const key of CATEGORY_ORDER) if ((doc.content[key] as { id: string }[]).some((e) => e.id === id)) return { category: key }
  const section = doc.extras.find((x) => x.items.some((i) => i.id === id))
  return section ? { section } : null
}

/** The category to open when a template section holding several is edited. */
export const leadCategory = (doc: FolioDoc, section: PageSection): CategoryKey => section.cats.find((c) => doc.content[c].length > 0) ?? section.cats[0]

export const categoriesIn = (section: PageSection) => section.cats.map((c) => CATEGORY_LABEL[c]).join(', ')
