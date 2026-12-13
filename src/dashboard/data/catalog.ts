import { EXAMPLE_FOLIOS } from '../../folio/examples'
import { TEMPLATE_INFO } from '../../templates/meta'

/**
 * Catalogue for search and listings: templates, example Folios and resources.
 */
export interface Template {
  id: string
  name: string
  summary: string
  bestFor: string
  sections: string[]
  thumbnail: string | null
}

/** The five official Folio templates (metadata lives with the template system). */
export const TEMPLATES: Template[] = TEMPLATE_INFO.map((t) => ({
  id: t.id,
  name: t.name,
  summary: t.description,
  bestFor: t.suitedFor,
  sections: ['All seven pieces'],
  thumbnail: null,
}))

export interface Example {
  id: string
  name: string
  focus: string
  school: string
  summary: string
  highlights: string[]
  template: string
}

/** The five example Folios: fictional students, one for each template. */
export const EXAMPLES: Example[] = EXAMPLE_FOLIOS.map((e) => ({ id: e.id, name: e.name, focus: e.focus, school: e.level, summary: e.summary, highlights: e.highlights, template: e.templateId }))

export interface Resource {
  id: string
  title: string
  summary: string
  minutes: number
  body: string[]
}

export const RESOURCES: Resource[] = [
  {
    id: 'first-piece',
    title: 'Choosing your first piece',
    summary: 'Start with the thing you would talk about for ten minutes without notes.',
    minutes: 3,
    body: [
      'Your first piece does not need to be your biggest win. Pick something you know well and can describe in detail.',
      'Projects and Experiences are often the easiest starting points, because they come with a clear role, a timeframe and an outcome.',
      'Once one piece is in, the rest are easier: Folio shows you where your story still has gaps.',
    ],
  },
  {
    id: 'describe-impact',
    title: 'Describing impact, not tasks',
    summary: 'Say what changed because of you, and how you know.',
    minutes: 4,
    body: [
      'A task says what you did. Impact says what happened next. Try asking: what was different afterwards?',
      'Numbers help when they are honest: people reached, time saved, funds raised, grades improved.',
      'If there is no number, describe the before and after in one sentence each.',
    ],
  },
  {
    id: 'skills-evidence',
    title: 'Backing skills with evidence',
    summary: 'Link every skill to at least one place you used it.',
    minutes: 2,
    body: [
      'A skill on its own is a claim. A skill connected to a project or experience is proof.',
      'In Build, use the “Where you used it” field to point to the piece that demonstrates it.',
    ],
  },
  {
    id: 'visuals',
    title: 'Photos and visuals that work',
    summary: 'Show the work itself, the process and the people involved.',
    minutes: 3,
    body: [
      'Prefer the real thing over stock images: the prototype, the poster, the stage.',
      'Keep a consistent crop and orientation across a section so it reads as one story.',
    ],
  },
  {
    id: 'sharing',
    title: 'Sharing your Folio',
    summary: 'When to share it, who with, and what to write alongside the link.',
    minutes: 3,
    body: [
      'Share once each piece you include is complete; a short, finished Folio beats a long, half-empty one.',
      'When sending it, add one line about why it is relevant to the person reading.',
    ],
  },
]

export type SearchResult = { kind: 'template' | 'example' | 'resource'; id: string; title: string; detail: string }

/** Local search across templates, examples and resources. */
export function searchCatalog(query: string): SearchResult[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const hit = (...parts: string[]) => parts.join(' ').toLowerCase().includes(q)
  return [
    ...TEMPLATES.filter((t) => hit(t.name, 'template', t.summary, t.bestFor)).map((t) => ({ kind: 'template' as const, id: t.id, title: `${t.name} template`, detail: t.bestFor })),
    ...EXAMPLES.filter((e) => hit(e.name, 'example', e.focus, e.summary)).map((e) => ({ kind: 'example' as const, id: e.id, title: e.name, detail: e.focus })),
    ...RESOURCES.filter((r) => hit(r.title, r.summary)).map((r) => ({ kind: 'resource' as const, id: r.id, title: r.title, detail: `${r.minutes} min read` })),
  ].slice(0, 8)
}
