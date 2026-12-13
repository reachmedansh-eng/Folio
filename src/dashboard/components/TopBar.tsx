import { appPath } from '../../lib/appPath'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BookOpen, LayoutGrid, Menu, Search, Users } from 'lucide-react'
import { ROUTES } from '../../routes'
import { searchCatalog, type SearchResult } from '../data/catalog'
import { useWorkspace } from '../store'

const KIND_ICON = { template: LayoutGrid, example: Users, resource: BookOpen }
const KIND_LABEL = { template: 'Template', example: 'Example', resource: 'Guide' }

function destination(r: SearchResult) {
  if (r.kind === 'template') return `${ROUTES.templates}?t=${r.id}`
  if (r.kind === 'example') return `${ROUTES.examples}?e=${r.id}`
  return `${ROUTES.resources}?r=${r.id}`
}

/** Local search across templates, examples and guides, as an accessible combobox. */
export function SearchBox() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const results = useMemo(() => searchCatalog(query), [query])
  const input = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const listId = useId()

  // “/” jumps to search from anywhere that isn't a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(el.tagName) && !el.isContentEditable) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [])

  const choose = (r: SearchResult) => {
    setOpen(false)
    setQuery('')
    input.current?.blur()
    navigate(destination(r))
  }

  const showing = open && query.trim().length > 0

  return (
    <div className="search" ref={wrap}>
      <Search className="search-icon" aria-hidden="true" strokeWidth={1.5} />
      <input
        ref={input}
        type="search"
        className="search-input"
        placeholder="Search for templates, examples..."
        aria-label="Search templates, examples and guides"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showing && results[active] ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(a + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(a - 1, 0))
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault()
            choose(results[active])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      {showing && (
        <div className="popover search-popover">
          {results.length ? (
            <ul id={listId} role="listbox" aria-label="Search results">
              {results.map((r, i) => {
                const Icon = KIND_ICON[r.kind]
                return (
                  <li
                    key={`${r.kind}-${r.id}`}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className="search-result"
                    onPointerEnter={() => setActive(i)}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => choose(r)}
                  >
                    <Icon aria-hidden="true" strokeWidth={1.5} />
                    <span className="search-result-text">
                      <span>{r.title}</span>
                      <span>{r.detail}</span>
                    </span>
                    <span className="search-kind">{KIND_LABEL[r.kind]}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p id={listId} className="search-empty" role="status">
              No templates, examples or guides match “{query.trim()}”.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** Bell with a popover. A new account has no notifications, so none are invented. */
export function Notifications() {
  const { workspace, dispatch } = useWorkspace()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const unread = workspace.notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="notify" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="icon-btn notify-btn"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell aria-hidden="true" strokeWidth={1.5} />
        {unread > 0 && <span className="notify-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div id={panelId} className="popover notify-popover" role="region" aria-label="Notifications">
          <div className="notify-head">
            <h2>Notifications</h2>
            {unread > 0 && (
              <button type="button" className="text-btn" onClick={() => dispatch({ type: 'notifications/read-all' })}>
                Mark all as read
              </button>
            )}
          </div>
          {workspace.notifications.length ? (
            <ul className="notify-list">
              {workspace.notifications.map((n) => (
                <li key={n.id} data-unread={!n.read || undefined}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="notify-empty">
              <Bell aria-hidden="true" strokeWidth={1.25} />
              <p>You’re all caught up.</p>
              <span>Updates about your Folio will appear here.</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  return (
    <div className="topbar">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu">
        <Menu aria-hidden="true" strokeWidth={1.5} />
      </button>
      <img src={appPath(appPath('/brand/wordmark.png'))} alt="Folio" width={187} height={79} className="topbar-mark" />
      <div className="topbar-tools">
        <SearchBox />
        <span className="topbar-divider" aria-hidden="true" />
        <Notifications />
      </div>
    </div>
  )
}
