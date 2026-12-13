import { supabase } from '../lib/supabase'

/**
 * The signed-in student's Folio in Supabase: one row in public.folios and their pictures in the
 * private `folio-media` bucket (see supabase/setup.sql). Row Level Security limits both to the owner.
 *
 * Pictures are private, so the page shows them through short-lived signed links. The database
 * never holds those links: it holds `storage:<path>` and the link is made again on every load.
 */

const BUCKET = 'folio-media'
const STORED = 'storage:'
const LINK_SECONDS = 60 * 60 * 24 * 7
const MAX_BYTES = 5 * 1024 * 1024
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }

/** Signed link → storage path, for every picture shown in this page view. */
const paths = new Map<string, string>()

export interface FolioRow {
  about: Record<string, unknown>
  content: Record<string, unknown>
  extras: unknown[]
  site: Record<string, unknown>
  draft: Record<string, unknown> | null
}

/** Rebuilds a JSON value, passing every string through `fn`. */
function mapStrings<T>(value: T, fn: (s: string) => string | null): T {
  if (typeof value === 'string') return fn(value) as T
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)])) as T
  return value
}

/** What goes to the database: signed links become storage paths, pictures that were never uploaded are left out. */
const toStored = <T,>(value: T): T =>
  mapStrings(value, (s) => {
    const path = paths.get(s)
    if (path) return STORED + path
    return s.startsWith('blob:') ? null : s
  })

async function fromStored<T>(value: T): Promise<T> {
  const wanted = new Set<string>()
  mapStrings(value, (s) => {
    if (s.startsWith(STORED)) wanted.add(s.slice(STORED.length))
    return s
  })
  const links = new Map<string, string>()
  if (supabase && wanted.size) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls([...wanted], LINK_SECONDS)
    for (const row of data ?? [])
      if (row.path && row.signedUrl) {
        links.set(row.path, row.signedUrl)
        paths.set(row.signedUrl, row.path)
      }
  }
  return mapStrings(value, (s) => (s.startsWith(STORED) ? (links.get(s.slice(STORED.length)) ?? null) : s))
}

/** The student's row, or null when they do not have one yet. Throws when it cannot be read. */
export async function loadFolio(userId: string): Promise<FolioRow | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('folios').select('about, content, extras, site, draft').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data ? fromStored(data as FolioRow) : null
}

export async function saveFolio(userId: string, row: FolioRow): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('folios').upsert({ user_id: userId, ...toStored(row) }, { onConflict: 'user_id' })
  if (error) throw error
}

export type Upload = { src: string } | { error: string }

/** Puts one picture in the student's own folder and returns a link the page can show. */
export async function uploadPicture(userId: string, file: File): Promise<Upload> {
  if (!supabase) return { src: URL.createObjectURL(file) }
  const ext = TYPES[file.type]
  if (!ext) return { error: 'Use a JPG, PNG, WebP, GIF or AVIF picture.' }
  if (file.size > MAX_BYTES) return { error: 'That picture is larger than 5 MB. Choose a smaller one.' }
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const failed: Upload = { error: 'The picture could not be uploaded. Please try again.' }
  const put = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (put.error) return failed
  const link = await supabase.storage.from(BUCKET).createSignedUrl(path, LINK_SECONDS)
  if (link.error || !link.data?.signedUrl) return failed
  paths.set(link.data.signedUrl, path)
  return { src: link.data.signedUrl }
}
