import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, TriangleAlert } from 'lucide-react'
import { EDIT } from '../routes'
import { CATEGORIES } from '../dashboard/data/categories'
import { useWorkspace } from '../dashboard/store'
import { DEFAULT_STYLE, activeTemplate, folioFromDoc, styleFor, withStyle, type ColorRole, type TemplateStyle } from '../folio/site'
import { SAMPLE_PRESETS, sampleFolio } from '../folio/sample'
import { normaliseHex } from '../templates/colour'
import { FONTS, loadFont } from '../templates/fonts'
import { TEMPLATE_OPTIONS, colorsFor, contrastProblems, defaultColors, resolveStyle } from '../templates/options'
import { TEMPLATE_REGISTRY, TemplateThumbnail, templateById } from '../templates/registry'
import { Choices, Group } from './shared'

/** The current template, its resolved choices, and a setter that only touches this template. */
function useStyle() {
  const { doc, edit } = useWorkspace()
  const id = activeTemplate(doc.site)
  const raw = styleFor(doc.site, id)
  return {
    id,
    meta: templateById(id)!,
    options: TEMPLATE_OPTIONS[id],
    style: resolveStyle(id, raw),
    set: (patch: Partial<TemplateStyle>) => edit((d) => ({ ...d, site: withStyle(d.site, patch, id) })),
  }
}

/** One colour: a picker for choosing by eye, and a HEX box for an exact value. */
function ColorControl({ label, note, value, custom, onChange, onReset }: { label: string; note: string; value: string; custom: boolean; onChange: (hex: string) => void; onReset: () => void }) {
  const id = useId()
  const [text, setText] = useState(value.toUpperCase())
  const [bad, setBad] = useState(false)
  // Follow changes made elsewhere (a palette, the picker, "Fix it") unless the box holds a half-typed value.
  useEffect(() => {
    setText(value.toUpperCase())
    setBad(false)
  }, [value])

  const type = (v: string) => {
    setText(v)
    const hex = normaliseHex(v)
    setBad(!hex && v.trim() !== '')
    if (hex && hex !== value) onChange(hex)
  }

  return (
    <div className="ed-color">
      <label className="ed-color-chip" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label}: choose a colour`} />
      </label>
      <div className="ed-color-text">
        <label htmlFor={id}>{label}</label>
        <span>{note}</span>
      </div>
      <input id={id} className="ed-hex" value={text} onChange={(e) => type(e.target.value)} onBlur={() => !normaliseHex(text) && (setText(value.toUpperCase()), setBad(false))} spellCheck={false} maxLength={7} aria-invalid={bad || undefined} aria-describedby={bad ? `${id}-e` : undefined} placeholder="#1E2FA0" />
      {custom && (
        <button type="button" className="text-btn ed-color-reset" onClick={onReset}>
          Reset
        </button>
      )}
      {bad && (
        <em id={`${id}-e`} className="form-error ed-color-error">
          Use a HEX colour such as #1E2FA0.
        </em>
      )}
    </div>
  )
}

function FontList({ fonts, value, onChange }: { fonts: string[]; value: string; onChange: (id: string) => void }) {
  const name = useId()
  // Each family is fetched so the list can show it in its own letters.
  useEffect(() => {
    fonts.forEach((f) => void loadFont(f))
  }, [fonts])
  return (
    <div className="ed-fonts" role="radiogroup" aria-label="Font">
      {fonts.map((f, i) => {
        const font = FONTS[f]
        return (
          <label key={f} className="ed-option ed-font" data-checked={f === value || undefined}>
            <input type="radio" name={name} checked={f === value} onChange={() => onChange(f)} />
            <span className="ed-font-sample" style={{ fontFamily: font.family }} aria-hidden="true">
              Every piece builds your story
            </span>
            <span className="ed-font-name">
              {font.label}
              <em>{i === 0 ? 'Template default' : font.tone}</em>
            </span>
          </label>
        )
      })}
    </div>
  )
}

/* ============================== Appearance ============================== */

export function AppearancePanel() {
  const { id, meta, options, style, set } = useStyle()
  const colors = colorsFor(id, style)
  const base = defaultColors(id)
  const problems = contrastProblems(id, style)
  const changed = style.palette !== 'default' || Object.keys(style.colors).length > 0 || style.font !== options.fonts[0] || style.images !== DEFAULT_STYLE.images
  const setColor = (role: ColorRole, hex: string) => set({ colors: { ...style.colors, [role]: hex } })
  const resetColor = (role: ColorRole) => {
    const { [role]: _dropped, ...rest } = style.colors
    void _dropped
    set({ colors: rest })
  }

  return (
    <div className="ed-pane">
      <header className="ed-head">
        <div className="ed-head-row">
          <h2 className="ed-title">Appearance</h2>
        </div>
      </header>
      <p className="ed-lede">Colours and type for {meta.name}. Every change shows on your website straight away.</p>

      <section className="ed-current">
        <div>
          <p className="ed-current-label">Template</p>
          <p className="ed-current-name">{meta.name}</p>
          <p className="ed-current-kind">{meta.personality}</p>
        </div>
        <Link to={EDIT.template} className="btn btn-quiet">
          Change Template
        </Link>
      </section>

      <Group title="Colour palettes" note="Ready-made sets that suit this template. Pick one, then adjust any colour below.">
        <div className="ed-palettes" role="radiogroup" aria-label="Colour palette">
          {options.palettes.map((p) => {
            const c = { ...base, ...p.colors }
            const on = style.palette === p.id && Object.keys(style.colors).length === 0
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} className="ed-palette" onClick={() => set({ palette: p.id, colors: {} })}>
                <span className="ed-palette-chips" aria-hidden="true">
                  {options.roles.map((r) => (
                    <span key={r.role} style={{ background: c[r.role] }} />
                  ))}
                </span>
                <span>{p.label}</span>
              </button>
            )
          })}
        </div>
      </Group>

      <Group title="Your colours" note="Choose by eye, or type an exact HEX value.">
        <div className="ed-colors">
          {options.roles.map((r) => (
            <ColorControl key={r.role} label={r.label} note={r.note} value={colors[r.role]} custom={Boolean(style.colors[r.role])} onChange={(hex) => setColor(r.role, hex)} onReset={() => resetColor(r.role)} />
          ))}
        </div>
        {problems.length > 0 && (
          <ul className="ed-warnings" role="status">
            {problems.map((p) => (
              <li key={p.label}>
                <TriangleAlert aria-hidden="true" strokeWidth={1.5} />
                <span>{p.label}.</span>
                <button type="button" className="text-btn" onClick={() => setColor(p.role, p.fixed)}>
                  Fix it
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="ed-group-note">Text placed on your accent colours is set light or dark automatically, so it stays readable.</p>
      </Group>

      <Group title="Font" note={options.fontTarget === 'titles' ? `Sets ${meta.name}’s titles. Reading text stays in Poppins.` : `${options.fonts.length} fonts chosen for ${meta.name}.`}>
        <FontList fonts={options.fonts} value={style.font} onChange={(font) => set({ font })} />
      </Group>

      {options.images ? (
        <Group title="Pictures">
          <Choices label="Pictures" choices={options.images} value={style.images} onChange={(images) => set({ images })} />
        </Group>
      ) : (
        <Group title="Pictures" note={`${meta.name} prints every picture in its two inks, so your accent colours are also your picture colours.`} />
      )}

      <button type="button" className="btn btn-text ed-reset" disabled={!changed} onClick={() => set({ palette: 'default', colors: {}, font: options.fonts[0], images: DEFAULT_STYLE.images })}>
        Reset to {meta.name} defaults
      </button>
    </div>
  )
}

/* =============================== Template =============================== */

export function TemplatePanel() {
  const { doc, edit, notify } = useWorkspace()
  const current = activeTemplate(doc.site)
  // Thumbnails show the student's own Folio once it has content; until then, neutral sample content.
  const total = CATEGORIES.reduce((n, c) => n + doc.content[c.id].length, 0)
  const folio = useMemo(() => (total > 0 ? folioFromDoc(doc) : sampleFolio(SAMPLE_PRESETS[1].counts)), [doc, total])

  return (
    <div className="ed-pane">
      <header className="ed-head">
        <Link to={EDIT.appearance} className="back-link">
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} /> Appearance
        </Link>
        <div className="ed-head-row">
          <h2 className="ed-title">Change Template</h2>
        </div>
      </header>
      <p className="ed-lede">Your content and sections stay exactly as they are. Only the design changes, and you can switch back at any time.</p>
      <ul className="ed-templates">
        {TEMPLATE_REGISTRY.map((t) => {
          const selected = t.id === current
          return (
            <li key={t.id} className="ed-template" data-selected={selected || undefined}>
              <div className="ed-template-thumb">
                <TemplateThumbnail templateId={t.id} folio={folio} ratio={16 / 10} look={styleFor(doc.site, t.id)} />
              </div>
              <div className="ed-template-body">
                <h3>{t.name}</h3>
                <p>{t.personality}</p>
                {selected ? (
                  <span className="ed-template-current" role="status">
                    <Check aria-hidden="true" strokeWidth={2} /> Current template
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-quiet ed-btn-sm"
                    aria-label={`Use the ${t.name} template`}
                    onClick={() => {
                      edit((d) => ({ ...d, site: { ...d.site, templateId: t.id } }))
                      notify(`Switched to ${t.name}. Your content is unchanged.`)
                    }}
                  >
                    Use this template
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {total === 0 && <p className="ed-add-note">Shown with sample content until you add your own.</p>}
    </div>
  )
}
