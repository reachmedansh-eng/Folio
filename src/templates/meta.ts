/** Template metadata only (no renderer code), safe to import anywhere in the app. */
export type TemplateId = 'maison' | 'vertex' | 'linen' | 'monarch' | 'atelier'

export interface TemplateInfo {
  id: TemplateId
  name: string
  personality: string
  description: string
  suitedFor: string
}

export const TEMPLATE_INFO: TemplateInfo[] = [
  { id: 'maison', name: 'Maison', personality: 'Literary / Refined', description: 'A young author’s website: a narrow literary serif, your name in giant italic, your work as a table of contents that opens into manuscript pages, and achievements as margin notes.', suitedFor: 'Writing, literature, humanities, journalism, communication, philosophy' },
  { id: 'vertex', name: 'Vertex', personality: 'Tech / Futuristic', description: 'A dark, precise developer-style portfolio. Your photo and headline up front, projects as stacked case cards, skills as a keyboard and your path as a commit log.', suitedFor: 'Technology, AI, engineering, computer science, digital products, startups' },
  { id: 'linen', name: 'Linen', personality: 'Minimal / Bold', description: 'A studio sheet on dashed column guides: wide capital headings, your name across the page, an introduction that fills in as it is read, and one black band for your achievements.', suitedFor: 'Well-rounded profiles across academics, projects, leadership and interests' },
  { id: 'monarch', name: 'Monarch', personality: 'Institutional / Editorial', description: 'Your Folio set like a serious journal of affairs: your name as the masthead, a cover story with your portrait, quiet serif type, and your achievements on a navy band.', suitedFor: 'Economics, law, policy, international relations, debate, leadership' },
  { id: 'atelier', name: 'Atelier', personality: 'Artistic / Expressive', description: 'Every project printed as its own poster in spot ink. The series stacks onto a wall, then the wall pulls back to show every piece together.', suitedFor: 'Fine art, design, photography, illustration, architecture, film, fashion' },
]
