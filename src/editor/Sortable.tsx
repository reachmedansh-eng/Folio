import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { GripVertical } from 'lucide-react'

/**
 * A vertical list whose rows can be dragged into a new order.
 *
 * The dragged row follows the pointer on one axis only and the other rows slide aside to show
 * where it will land; on release it snaps into that slot. There is no free placement: a row is
 * always in exactly one position in the list. The handle also works from the keyboard
 * (arrow keys), so reordering never depends on a pointer.
 */
export function Sortable<T extends { id: string }>({
  items,
  onReorder,
  children,
  label,
  className = '',
  nameOf,
}: {
  items: T[]
  onReorder: (ids: string[]) => void
  /** Renders one row; place `handle` where the grip should sit */
  children: (item: T, handle: ReactNode, index: number) => ReactNode
  label: string
  className?: string
  nameOf: (item: T) => string
}) {
  const rows = useRef(new Map<string, HTMLLIElement>())
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dy: number; size: number } | null>(null)
  const [said, setSaid] = useState('')

  const commit = (from: number, to: number) => {
    if (from === to) return
    const ids = items.map((i) => i.id)
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    onReorder(ids)
    setSaid(`${nameOf(items[from])} moved to position ${to + 1} of ${items.length}.`)
  }

  // The drag is followed on the window, so it continues wherever the pointer goes.
  const down = (e: PointerEvent<HTMLButtonElement>, index: number) => {
    if (e.button !== 0 || items.length < 2) return
    e.preventDefault()
    const rects = items.map((i) => rows.current.get(i.id)!.getBoundingClientRect())
    const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0
    const mids = rects.map((r) => r.top + r.height / 2)
    const startY = e.clientY
    const id = items[index].id
    const size = rects[index].height + gap
    let to = index
    const move = (ev: globalThis.PointerEvent) => {
      const dy = ev.clientY - startY
      const centre = mids[index] + dy
      to = index
      mids.forEach((mid, i) => {
        if (i < index && centre < mid) to = Math.min(to, i)
        if (i > index && centre > mid) to = i
      })
      setDrag({ id, from: index, to, dy, size })
    }
    const end = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      commit(index, to)
      setDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    setDrag({ id, from: index, to: index, dy: 0, size })
  }

  const key = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (!by) return
    e.preventDefault()
    const to = index + by
    if (to < 0 || to >= items.length) return
    commit(index, to)
    const id = items[index].id
    requestAnimationFrame(() => rows.current.get(id)?.querySelector<HTMLElement>('.ed-grip')?.focus())
  }

  const shift = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined
    if (index === drag.from) return { transform: `translateY(${drag.dy}px)`, zIndex: 2, transition: 'none' }
    if (drag.from < drag.to && index > drag.from && index <= drag.to) return { transform: `translateY(${-drag.size}px)` }
    if (drag.to < drag.from && index >= drag.to && index < drag.from) return { transform: `translateY(${drag.size}px)` }
    return undefined
  }

  return (
    <>
      <ol className={`ed-sortable ${className}`} aria-label={label} data-dragging={drag ? true : undefined}>
        {items.map((item, index) => (
          <li
            key={item.id}
            ref={(el) => {
              if (el) rows.current.set(item.id, el)
              else rows.current.delete(item.id)
            }}
            className="ed-sortable-row"
            data-lifted={drag?.id === item.id || undefined}
            style={shift(index)}
          >
            {children(
              item,
              <button
                type="button"
                className="ed-grip"
                aria-label={`Reorder ${nameOf(item)}. Drag, or use the up and down arrow keys.`}
                title="Drag to reorder"
                disabled={items.length < 2}
                onPointerDown={(e) => down(e, index)}
                onKeyDown={(e) => key(e, index)}
              >
                <GripVertical aria-hidden="true" strokeWidth={1.5} />
              </button>,
              index,
            )}
          </li>
        ))}
      </ol>
      <span className="ed-sr" role="status" aria-live="polite">
        {said}
      </span>
    </>
  )
}
