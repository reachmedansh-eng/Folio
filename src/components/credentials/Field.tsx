import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  name: string
  label: string
  error?: string
  hint?: string
  /** Adds a show/hide control for password fields */
  revealable?: boolean
}

/**
 * A labelled input that sits on its own ruled line, like the page beside it.
 * The line draws in on focus; errors appear directly beneath and are announced.
 */
export const Field = forwardRef<HTMLInputElement, Props>(function Field(
  { name, label, error, hint, revealable, type = 'text', ...rest },
  ref,
) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined

  return (
    <div className="field" data-invalid={error ? 'true' : undefined}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="field-control">
        <input
          ref={ref}
          id={id}
          name={name}
          type={revealable && visible ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="field-input"
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            className="field-reveal"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            aria-controls={id}
          >
            {visible ? <EyeOff aria-hidden="true" strokeWidth={1.5} /> : <Eye aria-hidden="true" strokeWidth={1.5} />}
          </button>
        )}
        <span className="field-rule" aria-hidden="true" />
      </div>
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
