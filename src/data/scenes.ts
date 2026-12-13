import type { LucideIcon } from 'lucide-react'
import {
  Award,
  Briefcase,
  ChartColumn,
  Code,
  Box,
  Camera,
  Crown,
  FileText,
  Flag,
  Footprints,
  Gamepad2,
  Globe,
  Heart,
  Landmark,
  Medal,
  MessageSquare,
  Mic,
  Music,
  Settings,
  Trophy,
  Users,
  Volleyball,
} from 'lucide-react'

/**
 * The seven pieces of the official Folio icon. Each file is a layer cut
 * from the icon itself (public/brand/pieces), so stacking all seven
 * reproduces the original mark pixel for pixel.
 */
export type PieceKey = 'cap' | 'headRight' | 'headLeft' | 'torsoLeft' | 'torsoRight' | 'baseLeft' | 'baseRight'

export const PIECES: PieceKey[] = ['cap', 'headLeft', 'headRight', 'torsoLeft', 'torsoRight', 'baseLeft', 'baseRight']

export interface Chip {
  label: string
  icon: LucideIcon
}

export interface Scene {
  id: string
  /** Heading shown for scenes 02–09 */
  title: string
  description: string
  tagline: string
  piece?: PieceKey
  accent?: string
  chips?: Chip[]
}

/** Neutral grey used when the mortarboard is first singled out in scene 02 */
export const INTRO_GREY = '#8d8d8d'

export const SCENES: Scene[] = [
  {
    id: 'hero',
    title: 'Every piece, builds your story.',
    description:
      'Folio is the interactive portfolio for students — where your projects, achievements, skills, experiences and interests come together in one place.',
    tagline: 'Scroll to explore',
  },
  {
    id: 'intro',
    title: 'It starts with you.',
    description: 'Your story is made up of different pieces. Scroll to explore what they are.',
    tagline: 'One piece at a time.',
    piece: 'cap',
    accent: INTRO_GREY,
  },
  {
    id: 'achievements',
    title: 'Achievements',
    description: 'Recognitions, awards and milestones that define your journey.',
    tagline: 'Your achievements, your impact.',
    piece: 'cap',
    accent: '#6f97ff',
    chips: [
      { label: 'Awards', icon: Trophy },
      { label: 'Competitions', icon: Medal },
      { label: 'Certifications', icon: Award },
    ],
  },
  {
    id: 'projects',
    title: 'Projects',
    description: 'The things you build, write, design or ship — shown with the work itself, not just a description.',
    tagline: 'Ideas into real work.',
    piece: 'headRight',
    accent: '#f3d25f',
    chips: [
      { label: 'Personal Projects', icon: FileText },
      { label: 'School Projects', icon: Code },
      { label: 'Side Projects', icon: Box },
    ],
  },
  {
    id: 'skills',
    title: 'Skills',
    description: 'What you can actually do, from technical tools to communication.',
    tagline: 'Skills that create opportunities.',
    piece: 'headLeft',
    accent: '#f0808f',
    chips: [
      { label: 'Technical Skills', icon: Settings },
      { label: 'Soft Skills', icon: MessageSquare },
      { label: 'Languages', icon: ChartColumn },
    ],
  },
  {
    id: 'leadership',
    title: 'Leadership',
    description: "Initiatives, teams and responsibilities you've been a part of.",
    tagline: 'Leading beyond the classroom.',
    piece: 'torsoLeft',
    accent: '#43d69b',
    chips: [
      { label: 'Clubs', icon: Users },
      { label: 'Initiatives', icon: Flag },
      { label: 'Leadership Roles', icon: Crown },
    ],
  },
  {
    id: 'experiences',
    title: 'Experiences',
    description: 'Internships, programmes and real-world exposure.',
    tagline: 'Real experiences, real growth.',
    piece: 'torsoRight',
    accent: '#9b6dff',
    chips: [
      { label: 'Internships', icon: Briefcase },
      { label: 'Programmes', icon: Landmark },
      { label: 'Work Experience', icon: Globe },
    ],
  },
  {
    id: 'interests',
    title: 'Interests',
    description: 'What drives you, outside academics.',
    tagline: 'More than just academics.',
    piece: 'baseLeft',
    accent: '#ff8d45',
    chips: [
      { label: 'Sports', icon: Volleyball },
      { label: 'Arts', icon: Music },
      { label: 'Hobbies', icon: Camera },
      { label: 'Other Interests', icon: Gamepad2 },
    ],
  },
  {
    id: 'extracurriculars',
    title: 'Extracurriculars',
    description: 'Activities, communities and passions that make you, you.',
    tagline: 'A more complete you.',
    piece: 'baseRight',
    accent: '#f5a488',
    chips: [
      { label: 'Debating', icon: Mic },
      { label: 'Sports', icon: Footprints },
      { label: 'Music', icon: Music },
      { label: 'Volunteering', icon: Heart },
    ],
  },
]

/** Which scene a piece opens when clicked on the character */
export const SCENE_FOR_PIECE: Record<PieceKey, number> = {
  cap: 2,
  headRight: 3,
  headLeft: 4,
  torsoLeft: 5,
  torsoRight: 6,
  baseLeft: 7,
  baseRight: 8,
}
