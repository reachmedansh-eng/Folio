import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ImagePlus } from 'lucide-react'
import type { Media } from '../folio/model'
import type { FieldDef } from './fields'
import { useWorkspace } from '../dashboard/store'

/* Small building blocks shared by the editor's panels. */

export function PanelHead({ back, backLabel, title, children, onBack }: { back?: string; backLabel?: string; title: string; children?: ReactNode; onBack?: (e: React.MouseEvent) => void }) {
  return (
    <header className="ed-head">
      {back && (
        <Link to={back} className="back-link" onClick={onBack}>
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} /> {backLabel}
        </Link>
      )}
      <div className="ed-head-row">
        <h2 className="ed-title">{title}</h2>
        {children}
      </div>
    </header>
  )
}

export function Group({ title, note, children, action }: { title: string; note?: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <section className="ed-group">
      <div className="ed-group-head">
        <h3 className="ed-group-title">{title}</h3>
        {action}
      </div>
      {note && <p className="ed-group-note">{note}</p>}
      {children}
    </section>
  )
}

/** A single-choice set of labelled rows. */
export function Choices({ label, choices, value, onChange }: { label: string; choices: { id: string; label: string; note?: string }[]; value: string; onChange: (id: string) => void }) {
  const name = useId()
  return (
    <div className="ed-options" role="radiogroup" aria-label={label}>
      {choices.map((c) => (
        <label key={c.id} className="ed-option" data-checked={c.id === value || undefined}>
          <input type="radio" name={name} checked={c.id === value} onChange={() => onChange(c.id)} />
          <span className="ed-option-text">
            <span>{c.label}</span>
            {c.note && <em>{c.note}</em>}
          </span>
        </label>
      ))}
    </div>
  )
}

export function Switch({ label, note, checked, onChange }: { label: string; note?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ed-switch">
      <span className="ed-option-text">
        <span>{label}</span>
        {note && <em>{note}</em>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="ed-switch-track" aria-hidden="true" />
    </label>
  )
}

/** Add, replace or remove one picture. `autoOpen` opens the file picker straight away. */
export function ImageField({ label, value, onChange, optional = true, autoOpen = false }: { label: string; value: Media | null; onChange: (m: Media | null) => void; optional?: boolean; autoOpen?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const { upload } = useWorkspace()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    if (!autoOpen) return
    box.current?.scrollIntoView({ block: 'center' })
    // Browsers only open a file picker straight after a click; when they decline, the field is in view and focused instead.
    try {
      input.current?.click()
    } catch {
      /* the picker stays closed */
    }
    box.current?.querySelector<HTMLElement>('button')?.focus()
  }, [autoOpen])

  const pick = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/') || busy) return
    setProblem(null)
    // Measured from the file itself, so the shape is known before the upload finishes.
    const local = URL.createObjectURL(file)
    const img = new Image()
    img.onload = async () => {
      const aspect = Number((img.naturalWidth / img.naturalHeight).toFixed(3)) || 1.5
      setBusy(true)
      const result = await upload(file)
      setBusy(false)
      URL.revokeObjectURL(local)
      if ('error' in result) setProblem(result.error)
      else onChange({ src: result.src, alt: value?.alt ?? '', aspect })
    }
    img.onerror = () => {
      URL.revokeObjectURL(local)
      setProblem('That file could not be read as a picture.')
    }
    img.src = local
  }

  return (
    <div ref={box} className="form-field form-span ed-image" data-attention={autoOpen || undefined}>
      <span id={`${id}-l`}>
        {label} {optional && <em className="ed-optional">Optional</em>}
      </span>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {value?.src ? (
        <div className="ed-image-set">
          <img src={value.src} alt="" />
          <div className="ed-image-side">
            <label className="form-field">
              <span>Describe the picture</span>
              <input value={value.alt} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder="For people who cannot see it" />
            </label>
            <div className="ed-image-actions">
              <button type="button" className="btn btn-quiet ed-btn-sm" onClick={() => input.current?.click()}>
                Replace
              </button>
              <button type="button" className="btn btn-text ed-btn-sm" onClick={() => onChange(null)}>
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="ed-image-add" aria-labelledby={`${id}-l`} onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" strokeWidth={1.5} />
          <span>Add a picture</span>
        </button>
      )}
      <p className="ed-image-status" role="status">
        {busy ? 'Uploading…' : problem}
      </p>
    </div>
  )
}

/** One form field. Every change is passed straight up, so the website updates as the student types. */
export function Field({ def, value, onChange, error, inputRef, autoOpen }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void; error?: string | null; inputRef?: Ref<HTMLInputElement>; autoOpen?: boolean }) {
  const id = useId()
  // A list typed with commas keeps the student's own text while they type.
  const [tags, setTags] = useState(() => (Array.isArray(value) ? value.join(', ') : ''))
  if (def.kind === 'image') return <ImageField label={def.label} value={(value as Media | null) ?? null} onChange={onChange} optional={def.optional} autoOpen={autoOpen} />
  const text = def.kind === 'tags' ? tags : String(value ?? '')
  const set = (v: string) => {
    if (def.kind !== 'tags') return onChange(v)
    setTags(v)
    onChange(v.split(',').map((t) => t.trim()).filter(Boolean))
  }
  const describedBy = [error && `${id}-err`, def.hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <label className={`form-field ${def.half ? '' : 'form-span'}`}>
      <span>
        {def.label} {def.optional && <em className="ed-optional">Optional</em>}
      </span>
      {def.kind === 'long' ? (
        <textarea rows={4} value={text} onChange={(e) => set(e.target.value)} placeholder={def.placeholder} aria-describedby={describedBy} />
      ) : (
        <input ref={inputRef} type={def.kind === 'url' ? 'url' : 'text'} inputMode={def.kind === 'url' ? 'url' : undefined} value={text} onChange={(e) => set(e.target.value)} placeholder={def.placeholder} aria-invalid={error ? true : undefined} aria-describedby={describedBy} />
      )}
      {error && (
        <em id={`${id}-err`} className="form-error">
          {error}
        </em>
      )}
      {def.hint && !error && (
        <em id={`${id}-hint`} className="ed-hint">
          {def.hint}
        </em>
      )}
    </label>
  )
}

/** Delete with a second step, in place: no dialog to dismiss. */
export function ConfirmDelete({ label, what, onDelete, className = 'btn btn-text ed-btn-sm' }: { label: string; what: string; onDelete: () => void; className?: string }) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        {label}
      </button>
    )
  return (
    <span className="ed-confirm" role="group" aria-label={`Delete ${what}?`}>
      <span>Delete {what}?</span>
      <button type="button" className="btn btn-text ed-btn-sm" onClick={() => setAsking(false)}>
        Keep
      </button>
      <button type="button" className="btn btn-quiet ed-btn-sm ed-danger" onClick={onDelete}>
        Delete
      </button>
    </span>
  )
}
