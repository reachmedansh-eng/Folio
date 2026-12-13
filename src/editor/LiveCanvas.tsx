import { useCallback, useDeferredValue, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Copy, EyeOff, GripVertical, Pencil, Trash2 } from 'lucide-react'
import { editCategory, editEntry, editSection, editSectionItem } from '../routes'
import { useWorkspace } from '../dashboard/store'
import { canAddSection } from '../folio/extras'
import type { FolioDoc } from '../folio/site'
import { FolioSiteLive } from './FolioSite'
import { copySection, deleteSection, leadCategory, locate, nudgeSection, pageSections, reorderShown, setSectionHidden, shownSections, type PageSection } from './structure'

/**
 * The website inside the editor, made directly editable.
 *
 * It is the real renderer. On top of it the editor draws only what it needs: an outline and
 * a small toolbar for the section under the pointer, a label for the thing a click would edit,
 * and, while a section is being dragged, a line showing the slot it will drop into. Clicking
 * opens the matching editor on the left; nothing is edited by position.
 */

interface Box {
  top: number
  left: number
  width: number
  height: number
}

interface Hover {
  section: { token: string; box: Box } | null
  target: { box: Box; label: string } | null
}

const boxOf = (el: Element, frame: DOMRect): Box => {
  const r = el.getBoundingClientRect()
  const top = Math.max(0, r.top - frame.top)
  const bottom = Math.min(frame.height, r.bottom - frame.top)
  return { top, left: Math.max(0, r.left - frame.left), width: Math.min(frame.width, r.width), height: Math.max(0, bottom - top) }
}

export function LiveCanvas({ doc, device }: { doc: FolioDoc; device: 'desktop' | 'phone' }) {
  const { edit, notify } = useWorkspace()
  const navigate = useNavigate()
  const frame = useRef<HTMLDivElement>(null)
  const shown = useDeferredValue(doc)
  const [hover, setHover] = useState<Hover>({ section: null, target: null })
  const [drag, setDrag] = useState<{ token: string; label: string; x: number; y: number; line: number; to: number } | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)
  const sections = pageSections(doc)
  const byToken = (token: string) => sections.find((s) => s.token === token)

  /** What a click on this element edits, from the innermost thing outwards. */
  const resolve = useCallback(
    (el: Element): { to: string; label: string; target: Element } | null => {
      const entry = el.closest('[data-entry]')
      if (entry) {
        const id = entry.getAttribute('data-entry')!
        const where = locate(doc, id)
        const picture = el.closest('.tm-media')
        if (where && 'category' in where) {
          const pic = picture && entry.contains(picture)
          return { to: editEntry(where.category, id) + (pic ? '?focus=media' : ''), label: pic ? 'Replace picture' : 'Edit entry', target: pic ? picture! : entry }
        }
        if (where && 'section' in where) {
          const pic = picture && entry.contains(picture)
          return { to: editSectionItem(where.section.id, id) + (pic ? '?focus=media' : ''), label: pic ? 'Replace picture' : 'Edit item', target: pic ? picture! : entry }
        }
      }
      const about = el.closest('[data-edit="about"]')
      if (about) return { to: editCategory('about'), label: 'Edit text', target: about }
      const sec = el.closest('[data-section]')
      const page = sec && sections.find((s) => s.token === sec.getAttribute('data-section'))
      if (sec && page) return { to: page.extra ? editSection(page.extra.id) : editCategory(leadCategory(doc, page)), label: 'Edit section', target: sec }
      return null
    },
    [doc, sections],
  )

  const onMove = (e: React.MouseEvent) => {
    if (drag || !frame.current) return
    const el = e.target as Element
    if (el.closest('.ed-live-tools')) return
    const rect = frame.current.getBoundingClientRect()
    const sec = el.closest('[data-section]')
    const hit = resolve(el)
    const token = sec?.getAttribute('data-section') ?? null
    if (token !== hover.section?.token) setConfirming(null)
    setHover({
      section: sec && token && byToken(token) ? { token, box: boxOf(sec, rect) } : null,
      target: hit && hit.target !== sec ? { box: boxOf(hit.target, rect), label: hit.label } : null,
    })
  }

  const clear = () => !drag && setHover({ section: null, target: null })

  // Links and buttons inside the website do not act here: a click means "edit this".
  const onClick = (e: React.MouseEvent) => {
    const el = e.target as Element
    if (el.closest('.ed-live-tools')) return
    e.preventDefault()
    e.stopPropagation()
    const hit = resolve(el)
    if (hit) navigate(hit.to)
  }

  /* ---------------- Dragging a section to a new slot ---------------- */

  const live = useRef({ y: 0, token: '', to: 0 })
  const slots = () => [...(frame.current?.querySelectorAll('[data-section]') ?? [])]

  const place = (clientX: number, clientY: number, token: string, label: string) => {
    const rect = frame.current!.getBoundingClientRect()
    const els = slots()
    let to = 0
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect()
      if (clientY > r.top + r.height / 2) to = i + 1
    })
    const edge = to < els.length ? els[to].getBoundingClientRect().top : els.length ? els[els.length - 1].getBoundingClientRect().bottom : rect.top
    live.current = { y: clientY, token, to }
    setDrag({ token, label, x: clientX - rect.left, y: clientY - rect.top, line: Math.min(rect.height - 2, Math.max(2, edge - rect.top)), to })
  }

  // The toolbar disappears while dragging, so the drag is followed on the window, not the handle.
  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>, section: PageSection) => {
    if (e.button !== 0) return
    e.preventDefault()
    const move = (ev: PointerEvent) => place(ev.clientX, ev.clientY, section.token, section.label)
    const end = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      const { token, to: slot } = live.current
      const tokens = slots().map((el) => el.getAttribute('data-section')!)
      const from = tokens.indexOf(token)
      const to = slot > from ? slot - 1 : slot
      if (from >= 0 && to !== from) {
        tokens.splice(from, 1)
        tokens.splice(to, 0, token)
        edit((d) => reorderShown(d, tokens))
      }
      setDrag(null)
      setHover({ section: null, target: null })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    place(e.clientX, e.clientY, section.token, section.label)
  }

  // While dragging near the top or bottom edge, the website scrolls so any slot can be reached.
  useEffect(() => {
    if (!drag) return
    let raf = 0
    const tick = () => {
      const el = frame.current
      const scroller = el?.querySelector('.tpl-scaled')
      if (el && scroller) {
        const r = el.getBoundingClientRect()
        const y = live.current.y
        const speed = y < r.top + 70 ? -(r.top + 70 - y) / 5 : y > r.bottom - 70 ? (y - (r.bottom - 70)) / 5 : 0
        if (speed) scroller.scrollTop += Math.max(-24, Math.min(24, speed))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [drag !== null])

  const active = hover.section && byToken(hover.section.token)
  const order = shownSections(doc).map((s) => s.token)
  const at = active ? order.indexOf(active.token) : -1
  const act = (fn: (d: FolioDoc, s: PageSection) => FolioDoc) => active && edit((d) => fn(d, pageSections(d).find((s) => s.token === active.token)!))

  return (
    <div ref={frame} className="ed-live-frame" data-device={device} data-dragging={drag ? true : undefined} onMouseMove={onMove} onMouseLeave={clear} onClickCapture={onClick} onScrollCapture={clear}>
      <FolioSiteLive doc={shown} canvas={device === 'phone' ? 390 : 1440} interactive />

      <div className="ed-live-over" aria-hidden={!active && !drag}>
        {hover.target && !drag && (
          <div className="ed-live-target" style={hover.target.box}>
            <span>{hover.target.label}</span>
          </div>
        )}
        {hover.section && active && !drag && hover.section.box.height > 0 && (
          <>
            <div className="ed-live-outline" style={hover.section.box} />
            <div className="ed-live-tools" style={{ top: Math.max(8, hover.section.box.top + 8), right: 8 }} role="toolbar" aria-label={`${active.label} section`}>
              <button type="button" className="ed-tool ed-tool-grip" title="Drag to move this section" aria-label={`Drag to move ${active.label}`} onPointerDown={(e) => startDrag(e, active)}>
                <GripVertical aria-hidden="true" strokeWidth={1.5} />
              </button>
              <span className="ed-tool-name">{active.label}</span>
              <button type="button" className="ed-tool" title="Edit" aria-label={`Edit ${active.label}`} onClick={() => navigate(active.extra ? editSection(active.extra.id) : editCategory(leadCategory(doc, active)))}>
                <Pencil aria-hidden="true" strokeWidth={1.5} />
              </button>
              <button type="button" className="ed-tool" title="Move up" aria-label={`Move ${active.label} up`} disabled={at <= 0} onClick={() => act((d, s) => nudgeSection(d, s.token, -1))}>
                <ArrowUp aria-hidden="true" strokeWidth={1.5} />
              </button>
              <button type="button" className="ed-tool" title="Move down" aria-label={`Move ${active.label} down`} disabled={at < 0 || at >= order.length - 1} onClick={() => act((d, s) => nudgeSection(d, s.token, 1))}>
                <ArrowDown aria-hidden="true" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                className="ed-tool"
                title="Hide"
                aria-label={`Hide ${active.label}`}
                onClick={() => {
                  act((d, s) => setSectionHidden(d, s, true))
                  notify(`${active.label} hidden. Show it again from Sections.`)
                  clear()
                }}
              >
                <EyeOff aria-hidden="true" strokeWidth={1.5} />
              </button>
              {active.extra && (
                <>
                  <button
                    type="button"
                    className="ed-tool"
                    title="Duplicate"
                    aria-label={`Duplicate ${active.label}`}
                    disabled={!canAddSection(doc.extras)}
                    onClick={() => {
                      act((d, s) => copySection(d, s).doc)
                      notify('Section duplicated.')
                    }}
                  >
                    <Copy aria-hidden="true" strokeWidth={1.5} />
                  </button>
                  {confirming === active.token ? (
                    <button
                      type="button"
                      className="ed-tool ed-tool-danger"
                      onClick={() => {
                        act((d, s) => deleteSection(d, s))
                        notify('Section deleted. You can add it again from Add Section.')
                        setConfirming(null)
                        clear()
                      }}
                    >
                      Delete?
                    </button>
                  ) : (
                    <button type="button" className="ed-tool" title="Delete" aria-label={`Delete ${active.label}`} onClick={() => setConfirming(active.token)}>
                      <Trash2 aria-hidden="true" strokeWidth={1.5} />
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
        {drag && (
          <>
            <div className="ed-live-line" style={{ top: drag.line }} />
            <div className="ed-live-ghost" style={{ left: drag.x, top: drag.y }}>
              <GripVertical aria-hidden="true" strokeWidth={1.5} /> {drag.label}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
