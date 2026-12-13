import { appPath } from '../../lib/appPath'
/**
 * The seven Folio categories, in their fixed order.
 * `piece` is the permanent category → puzzle-piece mapping; `pieceSrc` is the supplied piece file
 * (the same files Scene 10 uses, unmodified). Set it to null to fall back to a neutral placeholder.
 */
export type CategoryId = 'achievements' | 'projects' | 'skills' | 'leadership' | 'experiences' | 'interests' | 'extracurriculars'

export interface Category {
  id: CategoryId
  name: string
  singular: string
  piece: 'Mortarboard' | 'Right Piece of Face' | 'Left Piece of Face' | 'Upper Left Body' | 'Upper Right Body' | 'Lower Left Body' | 'Lower Right Body'
  pieceSrc: string | null
  prompt: string
  /** Labels for the add form, so each category asks the right questions */
  fields: { title: string; context: string; date: string; placeholderTitle: string; placeholderContext: string }
}

export const CATEGORIES: Category[] = [
  {
    id: 'achievements',
    name: 'Achievements',
    singular: 'achievement',
    piece: 'Mortarboard',
    pieceSrc: appPath('/brand/scene10/mortarboard.png'),
    prompt: 'Awards, competitions and certifications you have earned.',
    fields: { title: 'Achievement', context: 'Awarded by', date: 'Date', placeholderTitle: 'e.g. Regional Science Fair, 1st place', placeholderContext: 'e.g. State Science Council' },
  },
  {
    id: 'projects',
    name: 'Projects',
    singular: 'project',
    piece: 'Right Piece of Face',
    pieceSrc: appPath('/brand/scene10/face-right.png'),
    prompt: 'Things you have built, written, designed or shipped.',
    fields: { title: 'Project name', context: 'Your role', date: 'When', placeholderTitle: 'e.g. Solar-powered bike lock', placeholderContext: 'e.g. Designer and builder' },
  },
  {
    id: 'skills',
    name: 'Skills',
    singular: 'skill',
    piece: 'Left Piece of Face',
    pieceSrc: appPath('/brand/scene10/face-left.png'),
    prompt: 'Technical skills, soft skills and languages.',
    fields: { title: 'Skill', context: 'Where you used it', date: 'Since', placeholderTitle: 'e.g. Python', placeholderContext: 'e.g. Robotics club, data projects' },
  },
  {
    id: 'leadership',
    name: 'Leadership',
    singular: 'leadership role',
    piece: 'Upper Left Body',
    pieceSrc: appPath('/brand/scene10/body-upper-left.png'),
    prompt: 'Clubs, initiatives and roles where you led others.',
    fields: { title: 'Role', context: 'Organisation', date: 'When', placeholderTitle: 'e.g. Robotics Club Captain', placeholderContext: 'e.g. Westbrook Academy' },
  },
  {
    id: 'experiences',
    name: 'Experiences',
    singular: 'experience',
    piece: 'Upper Right Body',
    pieceSrc: appPath('/brand/scene10/body-upper-right.png'),
    prompt: 'Internships, programmes and work experience.',
    fields: { title: 'Experience', context: 'Organisation', date: 'When', placeholderTitle: 'e.g. Summer research internship', placeholderContext: 'e.g. City University Lab' },
  },
  {
    id: 'interests',
    name: 'Interests',
    singular: 'interest',
    piece: 'Lower Left Body',
    pieceSrc: appPath('/brand/scene10/body-lower-left.png'),
    prompt: 'What you are curious about outside the classroom.',
    fields: { title: 'Interest', context: 'How you explore it', date: 'Since', placeholderTitle: 'e.g. Astronomy', placeholderContext: 'e.g. Weekend stargazing, reading' },
  },
  {
    id: 'extracurriculars',
    name: 'Extracurriculars',
    singular: 'activity',
    piece: 'Lower Right Body',
    pieceSrc: appPath('/brand/scene10/body-lower-right.png'),
    prompt: 'Sport, music, debate, volunteering and more.',
    fields: { title: 'Activity', context: 'Club or organisation', date: 'When', placeholderTitle: 'e.g. Debate team', placeholderContext: 'e.g. Westbrook Debate Society' },
  },
]

export const categoryById = (id: string | undefined) => CATEGORIES.find((c) => c.id === id)
