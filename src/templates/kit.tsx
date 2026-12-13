import { cloneElement, isValidElement, useLayoutEffect, type CSSProperties, type ReactNode, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { FolioData, Media } from '../folio/model'

gsap.registerPlugin(ScrollTrigger)

/**
 * Shared plumbing for template renderers. Deliberately presentation-free: every template
 * owns its layout, type, colour and motion. The kit only provides the contract (props),
 * a replaceable media element, and a motion hook that respects thumbnails and reduced motion.
 */

export type RenderMode = 'full' | 'thumbnail'

export interface TemplateProps {
  folio: FolioData
  /** `thumbnail` renders a static first viewport: no motion, no WebGL */
  mode: RenderMode
  /** The student's layout choices for this template. Omitted means the template's own defaults. */
  settings?: RenderSettings
}

/** Structural choices a template may honour. Colour, type and image treatment are applied by the host. */
export interface RenderSettings {
  /** A project layout the template offers, or 'auto' for its own rhythm */
  projects?: string
  /** Show the template's in-page navigation, where it has one */
  nav?: boolean
  /** Section ids in the student's order, where the template supports reordering */
  order?: string[] | null
}

/**
 * Replaceable media. With a file it renders the image; without one it renders an element
 * the template styles as its own deliberate placeholder. Aspect ratio is held either way,
 * so a future upload drops in without moving the layout.
 */
export function MediaFrame({ media, className, fallbackAspect = 3 / 2, label = 'Image', style, priority = false }: { media: Media | null; className?: string; fallbackAspect?: number; label?: string; style?: CSSProperties; priority?: boolean }) {
  const aspect = media?.aspect ?? fallbackAspect
  return (
    <div className={`tm-media ${className ?? ''}`} style={{ aspectRatio: String(aspect), ...style }} data-empty={media?.src ? undefined : 'true'}>
      {media?.src ? (
        <img src={media.src} alt={media.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" />
      ) : (
        <span className="tm-media-ph" role="img" aria-label={media?.alt ?? label}>
          <span aria-hidden="true">{label}</span>
        </span>
      )}
    </div>
  )
}

/**
 * True when the visitor asked for reduced motion. In development, `?still` forces the same
 * static rendering so captures show settled content.
 */
export const prefersStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || (import.meta.env.DEV && new URLSearchParams(window.location.search).has('still'))

/**
 * Runs a template's scroll choreography once, scoped to its root, only in full mode and only
 * when the visitor allows motion. Content is visible by default; motion only animates from it.
 */
export function useTemplateMotion(root: RefObject<HTMLElement | null>, mode: RenderMode, setup: (q: (s: string) => Element[]) => void, deps: unknown[] = []) {
  useLayoutEffect(() => {
    if (mode !== 'full' || !root.current) return
    if (prefersStill()) return
    const ctx = gsap.context(() => setup(gsap.utils.selector(root)), root)
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    return () => {
      window.clearTimeout(refresh)
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, ...deps])
}

export const hasAny = (folio: FolioData) =>
  folio.projects.length + folio.achievements.length + folio.skills.length + folio.leadership.length + folio.experiences.length + folio.interests.length + folio.extracurriculars.length > 0

/** First sentence of a paragraph (for pull quotes and standfirsts). */
export const firstSentence = (text: string) => (text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text).trim()

/** Years mentioned in a free-text timeframe ("2024 – 2025", "2023 – present"). */
export function years(timeframe: string): [number, number] | null {
  const ys = (timeframe.match(/\d{4}/g) ?? []).map(Number)
  if (!ys.length) return null
  const end = /present|now|current/i.test(timeframe) ? new Date().getFullYear() : ys[ys.length - 1]
  return [ys[0], Math.max(ys[0], end)]
}

/**
 * A font size (in cqi) that lets a single line of display text fill a given share of the
 * container, whatever the length of the student's name. `em` is the face's average advance.
 */
export const fitSize = (text: string, share: number, max: number, em = 0.62) => `calc(var(--tpl-fit, 1) * min(${max}cqi, ${(share / (Math.max(text.length, 4) * em)).toFixed(2)}cqi))`

/** Marks a section's root element with its token, so the editor can find, select and reorder it. */
export const tagged = (node: ReactNode, token: string): ReactNode => (isValidElement(node) ? cloneElement(node as React.ReactElement<Record<string, unknown>>, { 'data-section': token }) : node)

/** Joins the parts that have a value, so an empty field never leaves stray punctuation. */
export const joined = (parts: (string | null | undefined | false)[], sep = ', ') => parts.map((p) => (p ? p.trim() : '')).filter(Boolean).join(sep)

/** A template's movable sections plus the student's optional sections, in page order. */
export const pageOrder = (core: string[], folio: FolioData, order?: string[] | null): string[] =>
  inOrder([...core.map((id) => ({ id })), ...folio.extras.map((x) => ({ id: `x:${x.id}` }))], order).map((s) => s.id)

/** The optional section a token ("x:<id>") refers to, if it is one. */
export const extraOf = (folio: FolioData, token: string) => (token.startsWith('x:') ? folio.extras.find((x) => `x:${x.id}` === token) : undefined)

/** Sorts a template's sections into the student's order; unknown or missing ids keep their place at the end. */
export function inOrder<T extends { id: string }>(sections: T[], order?: string[] | null): T[] {
  if (!order?.length) return sections
  const at = (id: string) => (order.indexOf(id) < 0 ? order.length + sections.findIndex((s) => s.id === id) : order.indexOf(id))
  return [...sections].sort((a, b) => at(a.id) - at(b.id))
}

/** Every picture a Folio carries, in reading order: projects first, then interests, then achievements. */
export const pictures = (folio: FolioData) =>
  [...folio.projects.map((p) => p.media), ...folio.interests.map((i) => i.media), ...folio.achievements.map((a) => a.media)].filter((m): m is Media => Boolean(m?.src))

export { gsap, ScrollTrigger }
