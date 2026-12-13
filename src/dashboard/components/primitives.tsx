import { appPath } from '../../lib/appPath'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, ImageIcon, X, type LucideIcon } from 'lucide-react'
import type { Category } from '../data/categories'
import type { AvatarPreset } from '../store'

/* ------------------------------------------------------------------ */
/* Avatar — shows an uploaded photo, otherwise the supplied faceless   */
/* default picture (male or female). The files are used unmodified;    */
/* CSS only scales each one so its circle fills the round frame.       */
/* ------------------------------------------------------------------ */
const DEFAULT_AVATARS: Record<AvatarPreset, { src: string; scale: number; left: number; top: number }> = {
  // Circle measured in the 1254 × 1254 files: male spans 95–1155, female 142–1102.
  male: { src: appPath('/brand/avatars/default-male.webp'), scale: 1.195, left: -9.6, top: -10.2 },
  female: { src: appPath('/brand/avatars/default-female.webp'), scale: 1.318, left: -15.4, top: -15.2 },
}

export function Avatar({ src, preset = 'male', size = 120, label }: { src?: string | null; preset?: AvatarPreset; size?: number; label: string }) {
  const fallback = DEFAULT_AVATARS[preset]
  return (
    <span className="avatar" style={{ width: size, height: size }} role="img" aria-label={label}>
      {src ? (
        <img src={src} alt="" />
      ) : (
        <img
          src={fallback.src}
          alt=""
          className="avatar-default"
          style={{ width: `${fallback.scale * 100}%`, height: `${fallback.scale * 100}%`, left: `${fallback.left}%`, top: `${fallback.top}%` }}
        />
      )}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* ImageSlot — a correctly sized, replaceable image area.             */
/* ------------------------------------------------------------------ */
export function ImageSlot({ src, alt, ratio = '16 / 10', label }: { src?: string | null; alt: string; ratio?: string; label?: string }) {
  return (
    <div className="image-slot" style={{ aspectRatio: ratio }} data-empty={src ? undefined : 'true'}>
      {src ? (
        <img src={src} alt={alt} />
      ) : (
        <span className="image-slot-empty" aria-hidden="true">
          <ImageIcon strokeWidth={1.25} />
          {label && <span>{label}</span>}
        </span>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* PieceSlot — reserved place for a category's supplied puzzle piece.  */
/* Neutral placeholder until `category.pieceSrc` is set.               */
/* ------------------------------------------------------------------ */
export function PieceSlot({ category, filled }: { category: Category; filled: boolean }) {
  return (
    <span className="piece-slot" data-filled={filled || undefined} data-piece={category.piece} aria-hidden="true">
      {category.pieceSrc ? <img src={category.pieceSrc} alt="" /> : <span className="piece-slot-mark" />}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Modal — focus-trapped dialog with Escape / backdrop / close button.  */
/* ------------------------------------------------------------------ */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const node = panel.current
    node?.querySelector<HTMLElement>('[data-autofocus], button, [href], input, textarea, select')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'Tab' && node) {
        const items = [...node.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), textarea, select')]
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="modal-root" data-dash-portal>
      <div className="modal-backdrop" onClick={onClose} />
      <div ref={panel} className="modal" data-wide={wide || undefined} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X strokeWidth={1.5} aria-hidden="true" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.querySelector('[data-dash-root]') ?? document.body,
  )
}

/* ------------------------------------------------------------------ */
/* EmptyState                                                          */
/* ------------------------------------------------------------------ */
export function EmptyState({ icon: Icon, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty-state">
      {Icon && (
        <span className="empty-icon" aria-hidden="true">
          <Icon strokeWidth={1.4} />
        </span>
      )}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* ActionCard — icon circle, title, description, arrow (reference cards) */
/* ------------------------------------------------------------------ */
export function ActionCard({ icon: Icon, title, description, onClick }: { icon: LucideIcon; title: string; description: string; onClick: () => void }) {
  return (
    <button type="button" className="action-card" onClick={onClick}>
      <span className="action-icon" aria-hidden="true">
        <Icon strokeWidth={1.4} />
      </span>
      <span className="action-text">
        <span className="action-title">{title}</span>
        <span className="action-desc">{description}</span>
      </span>
      <ArrowRight className="action-arrow" strokeWidth={1.5} aria-hidden="true" />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* PageHeader — for the non-Home workspace views                       */
/* ------------------------------------------------------------------ */
export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: ReactNode; back?: ReactNode }) {
  return (
    <header className="page-header">
      {back}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">{title}</h1>
          {description && <p className="page-desc">{description}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </header>
  )
}
