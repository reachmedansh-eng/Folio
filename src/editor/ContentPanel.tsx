import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronRight, EyeOff, Pencil, Plus, UserRound } from 'lucide-react'
import { EDIT, editCategory, editEntry } from '../routes'
import { CATEGORIES, categoryById, type Category } from '../dashboard/data/categories'
import { useWorkspace } from '../dashboard/store'
import { PieceSlot } from '../dashboard/components/primitives'
import { MAX_ENTRIES, appendEntry, blankEntry, entryTitle, removeEntry, replaceEntry } from '../folio/model'
import { ABOUT_FIELDS, FIELDS, SUMMARY } from './fields'
import { ConfirmDelete, Field, ImageField, PanelHead } from './shared'
import { Sortable } from './Sortable'

type Values = Record<string, unknown> & { id: string }

/* ------------------------------ One entry ------------------------------ */

/** Edits one entry in place. Every keystroke goes to the draft, so the website follows along. */
function EntryForm({ category, entryId }: { category: Category; entryId: string }) {
  const { doc, edit, notify } = useWorkspace()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const key = category.id
  const entry = (doc.content[key] as unknown as Values[]).find((e) => e.id === entryId)
  const defs = FIELDS[key]
  const [error, setError] = useState<string | null>(null)
  const first = useRef<HTMLInputElement>(null)
  const back = editCategory(key)
  const focusMedia = params.get('focus') === 'media'
  const untitled = !entry || !String(entry[defs[0].key] ?? '').trim()

  useEffect(() => {
    if (!focusMedia) first.current?.focus()
  }, [focusMedia])
  // An id that no longer exists (deleted, or a stale link) returns to the category.
  useEffect(() => {
    if (!entry) navigate(back, { replace: true })
  }, [entry, back, navigate])

  if (!entry) return null

  const leave = (e?: React.SyntheticEvent) => {
    if (!untitled) return true
    e?.preventDefault()
    setError(`Give this ${category.singular} a name, or delete it.`)
    first.current?.focus()
    return false
  }

  return (
    <form
      className="ed-pane"
      noValidate
      aria-label={`Edit ${category.singular}`}
      onSubmit={(e) => {
        e.preventDefault()
        if (leave()) navigate(back)
      }}
    >
      <PanelHead back={back} backLabel={category.name} title={`Edit ${category.singular}`} onBack={leave} />
      <p className="ed-lede">Changes appear on your website as you type.</p>
      <div className="form-grid ed-form">
        {defs.map((d, i) => (
          <Field
            key={d.key}
            def={d}
            value={entry[d.key]}
            inputRef={i === 0 ? first : undefined}
            error={i === 0 ? error : null}
            autoOpen={d.kind === 'image' && focusMedia}
            onChange={(v) => {
              edit((doc) => ({ ...doc, content: replaceEntry(doc.content, key, { ...(doc.content[key] as unknown as Values[]).find((e) => e.id === entryId), [d.key]: v } as never) }))
              if (i === 0 && error) setError(null)
            }}
          />
        ))}
      </div>
      <div className="ed-form-actions">
        <ConfirmDelete
          label={`Delete ${category.singular}`}
          what={`this ${category.singular}`}
          onDelete={() => {
            edit((d) => ({ ...d, content: removeEntry(d.content, key, entryId) }))
            notify(`Deleted from ${category.name}.`)
            navigate(back)
          }}
        />
        <button type="submit" className="btn btn-primary">
          Done
        </button>
      </div>
    </form>
  )
}

/* ------------------------------ About you ------------------------------ */

function AboutForm() {
  const { doc, edit, workspace, dispatch } = useWorkspace()
  const photo = workspace.profile.avatar
  const style = workspace.profile.portraitStyle ?? 'photo'
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const first = useRef<HTMLInputElement>(null)
  const about = doc.about as unknown as Record<string, string>

  const leave = (e?: React.SyntheticEvent) => {
    if (doc.about.name.trim()) return true
    e?.preventDefault()
    setError('Your Folio needs your name.')
    first.current?.focus()
    return false
  }

  return (
    <form
      className="ed-pane"
      noValidate
      aria-label="About you"
      onSubmit={(e) => {
        e.preventDefault()
        if (leave()) navigate(EDIT.content)
      }}
    >
      <PanelHead back={EDIT.content} backLabel="All content" title="About you" onBack={leave} />
      <p className="ed-lede">Your name and introduction open your website, whichever template you use.</p>
      <div className="form-grid ed-form">
        {ABOUT_FIELDS.map((d, i) => (
          <Field
            key={d.key}
            def={d}
            value={about[d.key]}
            inputRef={i === 0 ? first : undefined}
            error={i === 0 ? error : null}
            onChange={(v) => {
              edit((doc) => ({ ...doc, about: { ...doc.about, [d.key]: String(v) } }))
              if (i === 0 && error) setError(null)
            }}
          />
        ))}
        <fieldset className="form-field form-span ed-portrait-style">
          <legend>How your website pictures you</legend>
          <div className="segmented" role="radiogroup" aria-label="How your website pictures you">
            {(
              [
                ['photo', 'Profile photo'],
                ['cube', '3D System Cube'],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={style === v} className="segment" onClick={() => dispatch({ type: 'photo/style', style: v })}>
                {label}
              </button>
            ))}
          </div>
          <p className="ed-hint">{style === 'cube' ? 'Vertex shows an animated 3D cube instead of your photo. Your photo stays saved for when you switch back.' : 'Templates that show a picture of you use the photo below.'}</p>
        </fieldset>
        <ImageField label="Photo for your website" value={photo ? { src: photo, alt: doc.about.name } : null} onChange={(m) => dispatch({ type: 'photo/set', src: m?.src ?? null })} />
        <p className="ed-hint form-span">This is also your profile picture. Some templates show it large, others not at all.</p>
      </div>
      <div className="ed-form-actions">
        <button type="submit" className="btn btn-primary">
          Done
        </button>
      </div>
    </form>
  )
}

/* ------------------------------ One category ------------------------------ */

function CategoryList({ category }: { category: Category }) {
  const { doc, edit, notify } = useWorkspace()
  const navigate = useNavigate()
  const key = category.id
  const entries = doc.content[key] as unknown as Values[]
  const full = entries.length >= MAX_ENTRIES
  const hidden = doc.site.hidden.includes(key)

  const titleOf = (e: Values) => entryTitle(key, e as never) || `Untitled ${category.singular}`
  const summary = (e: Values) =>
    SUMMARY[key]
      .map((f) => String(e[f] ?? '').trim())
      .filter(Boolean)
      .join(' · ')

  // A new entry exists only once the student asks for it, and never beyond five.
  const add = () => {
    if (full) return
    const entry = blankEntry(key)
    edit((d) => ({ ...d, content: appendEntry(d.content, key, entry) }))
    navigate(editEntry(key, entry.id))
  }

  return (
    <div className="ed-pane">
      <PanelHead back={EDIT.content} backLabel="All content" title={category.name}>
        <span className="ed-count" aria-label={`${entries.length} of ${MAX_ENTRIES} entries`}>
          {entries.length}/{MAX_ENTRIES}
        </span>
      </PanelHead>
      <p className="ed-lede">{category.prompt}</p>

      {hidden && (
        <p className="ed-flag">
          <EyeOff aria-hidden="true" strokeWidth={1.5} />
          <span>This section is hidden on your website.</span>
          <button type="button" className="text-btn" onClick={() => edit((d) => ({ ...d, site: { ...d.site, hidden: d.site.hidden.filter((k) => k !== key) } }))}>
            Show it
          </button>
        </p>
      )}

      {entries.length === 0 ? (
        <p className="ed-empty">
          No {category.name.toLowerCase()} yet. Add your first {category.singular} and it appears on your website.
        </p>
      ) : (
        <Sortable
          items={entries}
          label={`${category.name} entries`}
          className="ed-entries"
          nameOf={titleOf}
          onReorder={(ids) => edit((d) => ({ ...d, content: { ...d.content, [key]: [...(d.content[key] as unknown as Values[])].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) } }))}
        >
          {(e, handle, i) => (
            <div className="ed-entry">
              {handle}
              <span className="ed-entry-n" aria-hidden="true">
                {i + 1}
              </span>
              <div className="ed-entry-main">
                <h3>{titleOf(e)}</h3>
                {summary(e) && <p>{summary(e)}</p>}
              </div>
              <div className="ed-entry-actions">
                <button type="button" className="btn btn-quiet ed-btn-sm" onClick={() => navigate(editEntry(key, e.id))} aria-label={`Edit ${titleOf(e)}`}>
                  <Pencil aria-hidden="true" strokeWidth={1.5} /> Edit
                </button>
                <ConfirmDelete
                  label="Delete"
                  what={`this ${category.singular}`}
                  onDelete={() => {
                    edit((d) => ({ ...d, content: removeEntry(d.content, key, e.id) }))
                    notify(`Deleted from ${category.name}.`)
                  }}
                />
              </div>
            </div>
          )}
        </Sortable>
      )}

      <div className="ed-add">
        <button type="button" className="btn btn-primary" disabled={full} onClick={add}>
          <Plus aria-hidden="true" strokeWidth={1.75} /> Add {category.singular}
        </button>
        <p className="ed-add-note" role="status">
          {full ? `${category.name} is full. Five is the maximum; delete one to add another.` : `${MAX_ENTRIES - entries.length} of ${MAX_ENTRIES} still free. Drag an entry to change the order.`}
        </p>
      </div>
    </div>
  )
}

/* ------------------------------ All content ------------------------------ */

function ContentHome() {
  const { doc } = useWorkspace()
  const total = CATEGORIES.reduce((n, c) => n + doc.content[c.id].length, 0)
  return (
    <div className="ed-pane">
      <PanelHead title="Content">
        <span className="ed-count" aria-label={`${total} of 35 entries`}>
          {total}/35
        </span>
      </PanelHead>
      <p className="ed-lede">Seven pieces make your Folio. Each one holds up to five entries.</p>
      <ul className="ed-rows">
        <li>
          <Link to={editCategory('about')} className="ed-row">
            <span className="ed-row-icon" aria-hidden="true">
              <UserRound strokeWidth={1.5} />
            </span>
            <span className="ed-row-name">About you</span>
            <span className="ed-row-state">{doc.about.intro ? 'Written' : 'Add intro'}</span>
            <ChevronRight aria-hidden="true" strokeWidth={1.5} />
          </Link>
        </li>
        {CATEGORIES.map((c) => {
          const n = doc.content[c.id].length
          return (
            <li key={c.id}>
              <Link to={editCategory(c.id)} className="ed-row" aria-label={`${c.name}: ${n} of ${MAX_ENTRIES} entries`}>
                <PieceSlot category={c} filled={n > 0} />
                <span className="ed-row-name">{c.name}</span>
                <span className="ed-row-state">
                  {doc.site.hidden.includes(c.id) && <EyeOff aria-label="Hidden on your website" strokeWidth={1.5} />}
                  {n}/{MAX_ENTRIES}
                </span>
                <ChevronRight aria-hidden="true" strokeWidth={1.5} />
              </Link>
            </li>
          )
        })}
      </ul>
      <p className="ed-add-note">
        Want a gallery, certificates or a contact section too? Add them under <Link to={EDIT.sections}>Sections</Link>.
      </p>
    </div>
  )
}

/** Content: all seven categories, then one category's entries, then one entry's form. */
export function ContentPanel() {
  const { a: id, b: entryId } = useParams()
  const navigate = useNavigate()
  const category = categoryById(id)

  useEffect(() => {
    if (id && id !== 'about' && !category) navigate(EDIT.content, { replace: true })
  }, [id, category, navigate])

  if (id === 'about') return <AboutForm />
  if (!category) return <ContentHome />
  if (entryId) return <EntryForm key={entryId} category={category} entryId={entryId} />
  return <CategoryList category={category} />
}
