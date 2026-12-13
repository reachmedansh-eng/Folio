import type { CategoryKey } from '../folio/model'

/**
 * The form each category shows in the Website Editor. One definition per field keeps every
 * category's form focused on what that kind of entry needs, and gives a future backend a
 * single place to read the shape from.
 */
export type FieldKind = 'text' | 'long' | 'url' | 'tags' | 'image'

export interface FieldDef {
  key: string
  label: string
  kind: FieldKind
  placeholder?: string
  hint?: string
  /** Two short fields can share a row */
  half?: boolean
  optional?: boolean
}

const supporting: FieldDef = { key: 'supporting', label: 'Supporting information', kind: 'long', placeholder: 'Anything else worth knowing', optional: true }
const link = (label = 'Link'): FieldDef => ({ key: 'link', label, kind: 'url', placeholder: 'https://', optional: true })

export const FIELDS: Record<CategoryKey, FieldDef[]> = {
  projects: [
    { key: 'title', label: 'Project title', kind: 'text', placeholder: 'Project Title' },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Project Description', hint: 'What it is, what you did, and what came of it.' },
    { key: 'media', label: 'Picture', kind: 'image', optional: true },
    { key: 'date', label: 'Date', kind: 'text', placeholder: 'Year or month', half: true },
    { key: 'category', label: 'Category', kind: 'text', placeholder: 'Type of project', half: true },
    { key: 'technologies', label: 'Technologies or related skills', kind: 'tags', placeholder: 'Skill Name, Skill Name', hint: 'Separate each one with a comma.', optional: true },
    link('Link to the project'),
    supporting,
  ],
  achievements: [
    { key: 'title', label: 'Achievement title', kind: 'text', placeholder: 'Achievement Title' },
    { key: 'organisation', label: 'Organisation or context', kind: 'text', placeholder: 'Organisation', half: true },
    { key: 'date', label: 'Date', kind: 'text', placeholder: 'Year', half: true },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Achievement Description' },
    link('Supporting link'),
    { key: 'media', label: 'Picture', kind: 'image', optional: true },
  ],
  skills: [
    { key: 'name', label: 'Skill name', kind: 'text', placeholder: 'Skill Name' },
    { key: 'area', label: 'Related area', kind: 'text', placeholder: 'Area', hint: 'Skills with the same area are grouped together.' },
    { key: 'context', label: 'Where you have used it', kind: 'long', placeholder: 'Description' },
    supporting,
  ],
  leadership: [
    { key: 'role', label: 'Role', kind: 'text', placeholder: 'Role' },
    { key: 'organisation', label: 'Organisation or context', kind: 'text', placeholder: 'Organisation', half: true },
    { key: 'timeframe', label: 'Timeframe', kind: 'text', placeholder: 'Start year – end year', half: true },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Description' },
    { key: 'contribution', label: 'Your contribution', kind: 'long', placeholder: 'What changed because of you', optional: true },
    supporting,
  ],
  experiences: [
    { key: 'role', label: 'Role or title', kind: 'text', placeholder: 'Role' },
    { key: 'organisation', label: 'Organisation or context', kind: 'text', placeholder: 'Organisation', half: true },
    { key: 'timeframe', label: 'Timeframe', kind: 'text', placeholder: 'Start year – end year', half: true },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Description' },
    { key: 'contribution', label: 'Your contribution', kind: 'long', placeholder: 'What you added or learned', optional: true },
    supporting,
  ],
  interests: [
    { key: 'name', label: 'Interest', kind: 'text', placeholder: 'Interest' },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Description' },
    { key: 'media', label: 'Picture', kind: 'image', optional: true },
  ],
  extracurriculars: [
    { key: 'activity', label: 'Activity', kind: 'text', placeholder: 'Activity' },
    { key: 'role', label: 'Role or context', kind: 'text', placeholder: 'Role', half: true },
    { key: 'timeframe', label: 'Timeframe', kind: 'text', placeholder: 'Start year – end year', half: true },
    { key: 'description', label: 'Description', kind: 'long', placeholder: 'Description' },
    { key: 'contribution', label: 'Your contribution', kind: 'long', placeholder: 'What you added or learned', optional: true },
    supporting,
  ],
}

/** Fields shown under an entry's name in its category list. */
export const SUMMARY: Record<CategoryKey, string[]> = {
  projects: ['category', 'date'],
  achievements: ['organisation', 'date'],
  skills: ['area'],
  leadership: ['organisation', 'timeframe'],
  experiences: ['organisation', 'timeframe'],
  interests: [],
  extracurriculars: ['role', 'timeframe'],
}

export const ABOUT_FIELDS: FieldDef[] = [
  { key: 'name', label: 'Your name', kind: 'text', placeholder: 'Your Name' },
  { key: 'headline', label: 'Headline', kind: 'text', placeholder: 'A few words about what you do', hint: 'Shown beside your name.' },
  { key: 'intro', label: 'Introduction', kind: 'long', placeholder: 'A short paragraph that introduces you', hint: 'Two or three sentences work best.' },
  { key: 'school', label: 'School', kind: 'text', placeholder: 'School', half: true },
  { key: 'level', label: 'Year or level', kind: 'text', placeholder: 'Year', half: true },
  { key: 'location', label: 'Location', kind: 'text', placeholder: 'City, Country' },
]
