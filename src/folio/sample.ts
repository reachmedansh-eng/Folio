import { appPath } from '../lib/appPath'
import { CATEGORY_ORDER, MAX_ENTRIES, emptyFolio, type CategoryKey, type FolioData, type Identity } from './model'

/**
 * Neutral placeholder content for demonstrating templates. Deliberately generic:
 * no real people, organisations or work. Counts per category are configurable (0–5).
 */

const ORD = ['One', 'Two', 'Three', 'Four', 'Five']

const DESCRIPTIONS = [
  'A short description of the work: what it is, the question behind it, and what changed because of it.',
  'Description of the context, the approach taken and the outcome, written in two or three clear sentences.',
  'A concise summary of the idea, the process and the result.',
  'Description explaining the purpose, the role played and what was learned along the way, with enough detail to be useful to a reader.',
  'A brief description of the work and its result.',
]

const pick = <T,>(list: T[], i: number) => list[i % list.length]

/**
 * Authored abstract studies (public/templates/samples) standing in for a student's own
 * pictures, so previews show the usual case: most projects and interests have an image.
 */
const SAMPLE = (name: string) => appPath(`/templates/samples/${name}.svg`)
const PROJECT_MEDIA: [string, number][] = [['arches', 3 / 2], ['sphere', 4 / 5], ['bands', 3 / 2], ['board', 4 / 5], ['forms', 3 / 2]]
const INTEREST_MEDIA: [string, number][] = [['leaves', 4 / 5], ['stage', 3 / 2], ['tiles', 1], ['ripples', 4 / 5], ['data', 3 / 2]]

export const SAMPLE_IDENTITY: Identity = {
  name: 'Your Name',
  headline: 'A one-line headline about what you do and care about',
  intro:
    'A short introduction in your own words. Two or three sentences about who you are, what you are working towards, and the kind of problems you enjoy spending time on.',
  school: 'School or University',
  level: 'Year or Level',
  location: 'City, Country',
  portrait: null,
}

function build(key: CategoryKey, i: number, images: boolean) {
  const id = `${key}-${i + 1}`
  const d = pick(DESCRIPTIONS, i)
  switch (key) {
    case 'projects':
      return {
        id,
        title: `Project Title ${ORD[i]}`,
        description: d,
        media: { src: images ? SAMPLE(PROJECT_MEDIA[i][0]) : null, alt: `Sample image for Project Title ${ORD[i]}`, aspect: PROJECT_MEDIA[i][1] },
        date: '2025',
        link: 'https://example.com',
        technologies: ['Skill Name', 'Tool Name', 'Method'].slice(0, 2 + (i % 2)),
        category: 'Project Category',
        supporting: 'Supporting information',
      }
    case 'achievements':
      return { id, title: `Achievement Title ${ORD[i]}`, description: d, date: '2025', organisation: 'Organisation', link: 'https://example.com', media: null }
    case 'skills':
      return { id, name: `Skill Name ${ORD[i]}`, context: 'Where and how this skill was used.', area: pick(['Area One', 'Area Two'], i) }
    case 'leadership':
      return { id, role: `Role Title ${ORD[i]}`, organisation: 'Organisation', timeframe: '2024 – 2025', description: d, contribution: 'Contribution and outcome.' }
    case 'experiences':
      return { id, role: `Role Title ${ORD[i]}`, organisation: 'Organisation', timeframe: '2024 – 2025', description: d, contribution: 'Contribution and outcome.' }
    case 'interests':
      return { id, name: `Interest ${ORD[i]}`, description: 'A sentence on why this interest matters and how it is explored.', media: images ? { src: SAMPLE(INTEREST_MEDIA[i][0]), alt: `Sample image for Interest ${ORD[i]}`, aspect: INTEREST_MEDIA[i][1] } : null }
    case 'extracurriculars':
      return { id, activity: `Activity ${ORD[i]}`, role: 'Role', timeframe: '2023 – 2025', description: d, contribution: 'Contribution and outcome.' }
  }
}

export type SampleCounts = Record<CategoryKey, number>

export function sampleFolio(counts: SampleCounts, images = true): FolioData {
  const folio = emptyFolio(SAMPLE_IDENTITY) as Record<string, unknown>
  for (const key of CATEGORY_ORDER) {
    const n = Math.max(0, Math.min(MAX_ENTRIES, counts[key]))
    folio[key] = Array.from({ length: n }, (_, i) => build(key, i, images))
  }
  return folio as FolioData
}

/** Content presets used by the template previews to test every state from empty to full. */
export const SAMPLE_PRESETS: { id: string; label: string; counts: SampleCounts; images?: false }[] = [
  { id: 'full', label: 'Full (5 each)', counts: { achievements: 5, projects: 5, skills: 5, leadership: 5, experiences: 5, interests: 5, extracurriculars: 5 } },
  { id: 'balanced', label: 'Balanced', counts: { achievements: 2, projects: 3, skills: 4, leadership: 1, experiences: 2, interests: 3, extracurriculars: 1 } },
  { id: 'text', label: 'Balanced, no images', images: false, counts: { achievements: 2, projects: 3, skills: 4, leadership: 1, experiences: 2, interests: 3, extracurriculars: 1 } },
  { id: 'sparse', label: 'Sparse (1–2)', counts: { achievements: 1, projects: 1, skills: 2, leadership: 0, experiences: 1, interests: 0, extracurriculars: 0 } },
  { id: 'empty', label: 'Empty', counts: { achievements: 0, projects: 0, skills: 0, leadership: 0, experiences: 0, interests: 0, extracurriculars: 0 } },
]
