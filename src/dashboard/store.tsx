import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { CATEGORIES, type CategoryId } from './data/categories'
import { CATEGORY_ORDER, clampContent, emptyContent, type ExtraSection, type FolioContent, type Media, type PortraitStyle } from '../folio/model'
import { clampExtras } from '../folio/extras'
import { DEFAULT_SITE, type About, type FolioDoc, type SiteSettings } from '../folio/site'
import type { TemplateId } from '../templates/meta'
import { loadFolio, saveFolio, uploadPicture, type FolioRow, type Upload } from '../folio/cloud'

/**
 * Workspace state. The saved Folio (profile + content + site) is what My Folio and the Dashboard
 * show. The Website Editor works on `draft`, a copy that replaces the saved Folio only when the
 * student saves.
 *
 * With an account (`userId`), the workspace is read from and written to the student's row in
 * Supabase. Without one (the prototype), it lasts for the browser session only.
 */

export interface Profile {
  fullName: string
  role: string
  email: string
  bio: string
  school: string
  year: string
  location: string
  interests: string[]
  /** Object URL of an uploaded photo; null shows the default picture below */
  avatar: string | null
  /** Which supplied default picture to show when no photo is uploaded */
  avatarPreset: AvatarPreset
  /** How templates that support it picture the student on the website; the photo is kept either way */
  portraitStyle?: PortraitStyle
}

export type AvatarPreset = 'male' | 'female'

export interface Notice {
  id: string
  title: string
  body: string
  read: boolean
  createdAt: number
}

export type Theme = 'dark' | 'light'

export interface Workspace {
  profile: Profile
  /** Seven independent lists, each holding 0–5 entries */
  content: FolioContent
  /** Optional website sections (not Folio categories) */
  extras: ExtraSection[]
  site: SiteSettings
  /** Unsaved editor changes; null when there are none */
  draft: FolioDoc | null
  notifications: Notice[]
}

/** A brand-new account immediately after first login: nothing filled in. */
export function freshWorkspace(name: string, email: string): Workspace {
  return {
    profile: { fullName: name, role: 'Student', email, bio: '', school: '', year: '', location: '', interests: [], avatar: null, avatarPreset: 'male' },
    content: emptyContent(),
    extras: [],
    site: DEFAULT_SITE,
    draft: null,
    notifications: [],
  }
}

const aboutOf = (p: Profile): About => ({ name: p.fullName, headline: p.role, intro: p.bio, school: p.school, level: p.year, location: p.location })

/** The saved Folio as one document. */
export const savedDoc = (ws: Workspace): FolioDoc => ({ about: aboutOf(ws.profile), content: ws.content, extras: ws.extras, site: ws.site })

type Action =
  | { type: 'draft/edit'; recipe: (doc: FolioDoc) => FolioDoc }
  | { type: 'draft/save' }
  | { type: 'draft/discard' }
  | { type: 'profile/update'; patch: Partial<Profile> }
  | { type: 'photo/set'; src: string | null }
  | { type: 'photo/style'; style: PortraitStyle }
  | { type: 'template/select'; id: TemplateId }
  | { type: 'notifications/read-all' }

function reducer(state: Workspace, action: Action): Workspace {
  switch (action.type) {
    case 'draft/edit': {
      const next = action.recipe(state.draft ?? savedDoc(state))
      // Five is the hard maximum per category, whatever the caller did.
      return { ...state, draft: { ...next, content: clampContent(next.content), extras: clampExtras(next.extras) } }
    }
    case 'draft/save': {
      if (!state.draft) return state
      const { about, content, extras, site } = state.draft
      return {
        ...state,
        profile: { ...state.profile, fullName: about.name.trim() || state.profile.fullName, role: about.headline, bio: about.intro, school: about.school, year: about.level, location: about.location },
        content,
        extras,
        site,
        draft: null,
      }
    }
    case 'draft/discard':
      return { ...state, draft: null }
    case 'photo/set':
      // The website photo is the profile photo; changing it leaves unsaved About edits alone.
      return { ...state, profile: { ...state.profile, avatar: action.src } }
    case 'photo/style':
      return { ...state, profile: { ...state.profile, portraitStyle: action.style } }
    case 'profile/update': {
      const profile = { ...state.profile, ...action.patch }
      return { ...state, profile, draft: state.draft && { ...state.draft, about: aboutOf(profile) } }
    }
    case 'template/select':
      return { ...state, site: { ...state.site, templateId: action.id }, draft: state.draft && { ...state.draft, site: { ...state.draft.site, templateId: action.id } } }
    case 'notifications/read-all':
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) }
  }
}

const dropDeadExtras = (extras: ExtraSection[]) => clampExtras(extras.map((s) => ({ ...s, items: s.items.map((i) => (i.media?.src?.startsWith('blob:') ? { ...i, media: null } : i)) })))

/** Uploaded pictures are object URLs, which do not survive a reload. */
function dropDeadMedia(content: FolioContent): FolioContent {
  const out = { ...content }
  for (const key of CATEGORY_ORDER)
    (out[key] as unknown[]) = (content[key] as { media?: Media | null }[]).map((e) => (e.media?.src?.startsWith('blob:') ? { ...e, media: null } : e))
  return out
}

/** Tidies a stored Folio document, whatever shape an older save left it in. */
const tidyDoc = (doc: Partial<FolioDoc>, about: About): FolioDoc => ({
  about: { ...about, ...doc.about },
  content: clampContent({ ...emptyContent(), ...doc.content }),
  extras: clampExtras(doc.extras ?? []),
  site: { ...DEFAULT_SITE, ...doc.site },
})

const text = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)

/** The workspace held in the student's database row; a missing row is a brand-new account. */
function fromRow(row: FolioRow | null, name: string, email: string): Workspace {
  const fresh = freshWorkspace(name, email)
  if (!row) return fresh
  const a = row.about
  const profile: Profile = {
    fullName: text(a.name).trim() || name,
    role: text(a.headline, fresh.profile.role),
    email,
    bio: text(a.intro),
    school: text(a.school),
    year: text(a.level),
    location: text(a.location),
    interests: Array.isArray(a.interests) ? a.interests.filter((i): i is string => typeof i === 'string') : [],
    avatar: text(a.avatar) || null,
    avatarPreset: a.avatarPreset === 'female' ? 'female' : 'male',
    portraitStyle: a.portraitStyle === 'cube' ? 'cube' : 'photo',
  }
  const saved = tidyDoc({ content: row.content as unknown as FolioContent, extras: row.extras as ExtraSection[], site: row.site as unknown as SiteSettings }, aboutOf(profile))
  return { ...fresh, profile, content: saved.content, extras: saved.extras, site: saved.site, draft: row.draft ? tidyDoc(row.draft as Partial<FolioDoc>, saved.about) : null }
}

const toRow = (ws: Workspace): FolioRow => ({
  about: { ...aboutOf(ws.profile), interests: ws.profile.interests, avatar: ws.profile.avatar, avatarPreset: ws.profile.avatarPreset, portraitStyle: ws.profile.portraitStyle ?? 'photo' },
  content: ws.content as unknown as Record<string, unknown>,
  extras: ws.extras,
  site: ws.site as unknown as Record<string, unknown>,
  draft: ws.draft as unknown as Record<string, unknown> | null,
})

/** Reads the signed-in student's workspace from their account. */
export const loadWorkspace = async (userId: string, name: string, email: string) => fromRow(await loadFolio(userId), name, email)

const WORKSPACE_KEY = 'folio:prototype-workspace'
const THEME_KEY = 'folio:theme'

function load(name: string, email: string): Workspace {
  try {
    const raw = sessionStorage.getItem(WORKSPACE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Workspace
      // Workspaces saved before the editor existed have no `content`; they start fresh.
      if (saved.profile?.email === email && saved.content && saved.site && saved.extras)
        return {
          ...saved,
          profile: { ...saved.profile, avatarPreset: saved.profile.avatarPreset ?? 'male' },
          content: clampContent(dropDeadMedia({ ...emptyContent(), ...saved.content })),
          extras: dropDeadExtras(saved.extras),
          site: { ...DEFAULT_SITE, ...saved.site },
          draft: saved.draft ? { ...saved.draft, content: clampContent(dropDeadMedia({ ...emptyContent(), ...saved.draft.content })), extras: dropDeadExtras(saved.draft.extras ?? []) } : null,
        }
    }
  } catch {
    /* fall through to a fresh workspace */
  }
  return freshWorkspace(name, email)
}

interface Store {
  workspace: Workspace
  dispatch: (action: Action) => void
  theme: Theme
  setTheme: (theme: Theme) => void
  /** The saved Folio: what My Folio and the Dashboard show */
  saved: FolioDoc
  /** What the editor shows: the draft when there is one, otherwise the saved Folio */
  doc: FolioDoc
  /** True while the editor holds changes that have not been saved */
  dirty: boolean
  edit: (recipe: (doc: FolioDoc) => FolioDoc) => void
  save: () => void
  discard: () => void
  /** Saved entries in a category (0–5) */
  count: (category: CategoryId) => number
  /** Saved entries across all seven categories (0–35) */
  totalPieces: number
  toast: string | null
  notify: (message: string) => void
  /** True when the Folio is kept in the student's account rather than this browser session */
  synced: boolean
  /** Stores one picture and returns the address to show it from */
  upload: (file: File) => Promise<Upload>
}

const StoreContext = createContext<Store | null>(null)

/** How long the workspace must be still before it is written to the account. */
const SAVE_DELAY = 700

/** `userId` and `initial` come together: the signed-in student and the workspace read from their account. */
export function WorkspaceProvider({ name, email, userId = null, initial, children }: { name: string; email: string; userId?: string | null; initial?: Workspace; children: ReactNode }) {
  const [workspace, dispatch] = useReducer(reducer, undefined, () => initial ?? load(name, email))
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      return sessionStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (userId) return
    try {
      // Uploaded photos are object URLs that don't survive a reload, so they aren't kept.
      const { avatar: _avatar, ...profile } = workspace.profile
      void _avatar
      sessionStorage.setItem(WORKSPACE_KEY, JSON.stringify({ ...workspace, profile: { ...profile, avatar: null } }))
    } catch {
      /* storage unavailable: state lasts for this page view only */
    }
  }, [workspace, userId])

  const notify = useCallback((message: string) => setToast(message), [])

  // Signed in: every change is written to the student's row shortly after they stop.
  const written = useRef<string | null>(null)
  const latest = useRef(workspace)
  latest.current = workspace
  const failed = useRef(false)
  const write = useCallback(async () => {
    if (!userId) return
    const row = toRow(latest.current)
    const json = JSON.stringify(row)
    if (json === written.current) return
    const before = written.current
    written.current = json
    try {
      await saveFolio(userId, row)
      failed.current = false
    } catch {
      // Left as unwritten, so the next change (or the next attempt) sends it again.
      if (written.current === json) written.current = before
      if (!failed.current) notify('Your changes could not be saved to your account. Check your connection.')
      failed.current = true
    }
  }, [userId, notify])

  useEffect(() => {
    if (!userId) return
    // What was just read from the account does not need writing back.
    if (written.current === null) {
      written.current = JSON.stringify(toRow(workspace))
      return
    }
    const t = window.setTimeout(write, SAVE_DELAY)
    return () => window.clearTimeout(t)
  }, [workspace, userId, write])

  // Leaving the tab does not wait for the delay.
  useEffect(() => {
    if (!userId) return
    const flush = () => {
      if (document.visibilityState === 'hidden') void write()
    }
    document.addEventListener('visibilitychange', flush)
    return () => {
      document.removeEventListener('visibilitychange', flush)
      void write()
    }
  }, [userId, write])

  const upload = useCallback((file: File): Promise<Upload> => (userId ? uploadPicture(userId, file) : Promise.resolve({ src: URL.createObjectURL(file) })), [userId])

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    try {
      sessionStorage.setItem(THEME_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(t)
  }, [toast])

  const value = useMemo<Store>(() => {
    const saved = savedDoc(workspace)
    return {
      workspace,
      dispatch,
      theme,
      setTheme,
      saved,
      doc: workspace.draft ?? saved,
      dirty: workspace.draft !== null,
      edit: (recipe) => dispatch({ type: 'draft/edit', recipe }),
      save: () => dispatch({ type: 'draft/save' }),
      discard: () => dispatch({ type: 'draft/discard' }),
      count: (category) => workspace.content[category].length,
      totalPieces: CATEGORIES.reduce((n, c) => n + workspace.content[c.id].length, 0),
      toast,
      notify,
      synced: userId !== null,
      upload,
    }
  }, [workspace, theme, setTheme, toast, notify, userId, upload])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useWorkspace() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useWorkspace must be used inside <WorkspaceProvider>')
  return ctx
}
