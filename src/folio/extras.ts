import { MAX_EXTRA_ITEMS, MAX_EXTRA_SECTIONS, type ExtraItem, type ExtraSection, type ExtraType } from './model'

/**
 * The library of optional website sections.
 *
 * Each type belongs to one of five kinds. A kind decides what an item holds and which
 * structured layouts exist for it; the selected template then decides which of those layouts
 * it offers and how they are drawn. Students choose a layout; they never position anything.
 */

export type ExtraKind = 'media' | 'record' | 'quote' | 'text' | 'links'

export interface ExtraTypeInfo {
  type: ExtraType
  kind: ExtraKind
  label: string
  /** One line for the Add Section library */
  description: string
  /** What one item is called: "Add picture", "Add certificate" */
  item: string
  /** Labels for the item form */
  fields: Partial<Record<'title' | 'meta' | 'date' | 'text' | 'link' | 'media', string>>
  /** Label for the section's own body text, when it has one */
  body?: string
  note?: string
}

export const EXTRA_TYPES: ExtraTypeInfo[] = [
  { type: 'gallery', kind: 'media', label: 'Gallery', description: 'A set of pictures with short captions.', item: 'picture', fields: { media: 'Picture', title: 'Caption', text: 'More about it' } },
  { type: 'creations', kind: 'media', label: 'Creations', description: 'Things you have made: artwork, builds, writing, videos.', item: 'creation', fields: { media: 'Picture', title: 'Title', text: 'Description', link: 'Link' } },
  { type: 'featured', kind: 'media', label: 'Featured Work', description: 'One or two pieces you most want people to see.', item: 'piece', fields: { media: 'Picture', title: 'Title', text: 'Why it matters', link: 'Link' } },
  { type: 'certifications', kind: 'record', label: 'Certifications', description: 'Certificates and qualifications you have earned.', item: 'certificate', fields: { title: 'Certificate', meta: 'Issued by', date: 'Date', text: 'What it covered', link: 'Link to the certificate' } },
  { type: 'awards', kind: 'record', label: 'Awards', description: 'Prizes and recognition beyond your main achievements.', item: 'award', fields: { title: 'Award', meta: 'Awarded by', date: 'Date', text: 'What it was for', link: 'Link' } },
  { type: 'courses', kind: 'record', label: 'Courses', description: 'Courses and programmes you have completed.', item: 'course', fields: { title: 'Course', meta: 'Provider', date: 'Date', text: 'What you learned', link: 'Link' } },
  { type: 'publications', kind: 'record', label: 'Publications', description: 'Articles, essays, papers or posts you have published.', item: 'publication', fields: { title: 'Title', meta: 'Published in', date: 'Date', text: 'Summary', link: 'Link to read it' } },
  { type: 'volunteering', kind: 'record', label: 'Volunteering', description: 'Service and community work.', item: 'role', fields: { title: 'Role', meta: 'Organisation', date: 'Timeframe', text: 'What you did', link: 'Link' } },
  { type: 'learning', kind: 'record', label: 'Currently Learning', description: 'What you are working on or studying right now.', item: 'topic', fields: { title: 'Topic', meta: 'How you are learning it', date: 'Since', text: 'Notes' } },
  { type: 'testimonials', kind: 'quote', label: 'Testimonials', description: 'What teachers, mentors or teammates say about you.', item: 'testimonial', fields: { text: 'What they said', title: 'Their name', meta: 'Who they are' }, note: 'Ask the person before you publish their words.' },
  { type: 'text', kind: 'text', label: 'Custom Text', description: 'A block of your own writing: a statement, a note, a story.', item: 'paragraph', fields: {}, body: 'Text' },
  { type: 'links', kind: 'links', label: 'Links', description: 'Places to find more of your work.', item: 'link', fields: { title: 'Label', link: 'Address', text: 'Short note' } },
  { type: 'contact', kind: 'links', label: 'Contact', description: 'How people can reach you.', item: 'contact detail', fields: { title: 'Label', link: 'Email or address', text: 'Short note' }, body: 'Message', note: 'Only share details you are happy for anyone to see. If you are unsure, ask a parent or teacher first.' },
]

export const extraInfo = (type: ExtraType) => EXTRA_TYPES.find((t) => t.type === type) ?? EXTRA_TYPES[0]

/** Every structured layout a kind can take. Templates offer a subset (see templates/options). */
export const KIND_LAYOUTS: Record<ExtraKind, { id: string; label: string; note: string }[]> = {
  media: [
    { id: 'lead', label: 'Lead and supporting', note: 'One large picture, the rest beside it' },
    { id: 'grid', label: 'Three-column grid', note: 'Equal pictures in rows of three' },
    { id: 'two', label: 'Two columns', note: 'Larger pictures, two to a row' },
    { id: 'feature', label: 'Single feature', note: 'Each picture across the full width' },
    { id: 'list', label: 'Editorial list', note: 'Picture on one side, words on the other' },
  ],
  record: [
    { id: 'list', label: 'Structured list', note: 'One clear row per item' },
    { id: 'cards', label: 'Cards', note: 'A grid of equal panels' },
    { id: 'timeline', label: 'Timeline', note: 'In order, along a line, by date' },
  ],
  quote: [
    { id: 'stack', label: 'One at a time', note: 'Large quotes, one under another' },
    { id: 'columns', label: 'Side by side', note: 'Quotes in columns' },
  ],
  text: [
    { id: 'column', label: 'Reading column', note: 'A comfortable column of text' },
    { id: 'statement', label: 'Statement', note: 'Large type across the page' },
  ],
  links: [
    { id: 'list', label: 'List', note: 'One link per row' },
    { id: 'row', label: 'Row', note: 'Links side by side' },
  ],
}

const uid = () => crypto.randomUUID()

export const blankItem = (): ExtraItem => ({ id: uid(), title: '', text: '', meta: '', date: '', link: '', media: null })

export const newSection = (type: ExtraType): ExtraSection => ({ id: uid(), type, title: extraInfo(type).label, layout: 'auto', text: '', hidden: false, items: [] })

/** An item with nothing in it yet is kept in the editor but not shown on the website. */
export const itemHasContent = (i: ExtraItem) => Boolean(i.title.trim() || i.text.trim() || i.media?.src || i.link.trim())

export const itemLabel = (i: ExtraItem) => i.title.trim() || i.text.trim().slice(0, 40) || i.link.trim()

export const sectionHasContent = (s: ExtraSection) => Boolean(s.text.trim()) || s.items.some(itemHasContent)

/* ---------------- Pure edits. Limits are enforced here, not only in the interface. ---------------- */

export const canAddSection = (extras: ExtraSection[]) => extras.length < MAX_EXTRA_SECTIONS
export const canAddItem = (s: ExtraSection) => s.items.length < MAX_EXTRA_ITEMS

export const addSection = (extras: ExtraSection[], section: ExtraSection) => (canAddSection(extras) ? [...extras, section] : extras)

export const patchSection = (extras: ExtraSection[], id: string, patch: Partial<ExtraSection>) => extras.map((s) => (s.id === id ? { ...s, ...patch } : s))

export const removeSection = (extras: ExtraSection[], id: string) => extras.filter((s) => s.id !== id)

/** A copy with new ids, placed after the original. Returns the same list when the limit is reached. */
export function duplicateSection(extras: ExtraSection[], id: string): { extras: ExtraSection[]; copy: ExtraSection | null } {
  const at = extras.findIndex((s) => s.id === id)
  if (at < 0 || !canAddSection(extras)) return { extras, copy: null }
  const copy: ExtraSection = { ...extras[at], id: uid(), title: `${extras[at].title} copy`, items: extras[at].items.map((i) => ({ ...i, id: uid() })) }
  return { extras: [...extras.slice(0, at + 1), copy, ...extras.slice(at + 1)], copy }
}

const withItems = (extras: ExtraSection[], id: string, fn: (items: ExtraItem[]) => ExtraItem[]) => extras.map((s) => (s.id === id ? { ...s, items: fn(s.items).slice(0, MAX_EXTRA_ITEMS) } : s))

export const addItem = (extras: ExtraSection[], id: string, item: ExtraItem) => withItems(extras, id, (items) => (items.length < MAX_EXTRA_ITEMS ? [...items, item] : items))
export const patchItem = (extras: ExtraSection[], id: string, itemId: string, patch: Partial<ExtraItem>) => withItems(extras, id, (items) => items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)))
export const removeItem = (extras: ExtraSection[], id: string, itemId: string) => withItems(extras, id, (items) => items.filter((i) => i.id !== itemId))
export const orderItems = (extras: ExtraSection[], id: string, ids: string[]) => withItems(extras, id, (items) => [...items].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)))

export const clampExtras = (extras: ExtraSection[]) => extras.slice(0, MAX_EXTRA_SECTIONS).map((s) => (s.items.length > MAX_EXTRA_ITEMS ? { ...s, items: s.items.slice(0, MAX_EXTRA_ITEMS) } : s))
