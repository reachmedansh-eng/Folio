import { useEffect, useRef } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronRight, Copy, Eye, EyeOff, Lock, Pencil, Plus } from 'lucide-react'
import { ADD_SECTION, EDIT, editCategory, editSection, editSectionItem } from '../routes'
import { useWorkspace } from '../dashboard/store'
import { EXTRA_TYPES, KIND_LAYOUTS, addItem, addSection, blankItem, canAddItem, canAddSection, extraInfo, itemLabel, newSection, orderItems, patchItem, patchSection, removeItem } from '../folio/extras'
import { MAX_EXTRA_ITEMS, MAX_EXTRA_SECTIONS, type ExtraItem, type ExtraSection, type Media } from '../folio/model'
import { activeTemplate, extraToken, styleFor, withStyle } from '../folio/site'
import { TEMPLATE_OPTIONS, layoutFor, resolveStyle } from '../templates/options'
import { templateById } from '../templates/registry'
import { Choices, ConfirmDelete, Group, ImageField, PanelHead, Switch } from './shared'
import { Sortable } from './Sortable'
import { categoriesIn, copySection, deleteSection, leadCategory, pageSections, setOrder, setSectionHidden, type PageSection } from './structure'

/* ------------------------------ One item in an optional section ------------------------------ */

const ITEM_FIELDS = ['media', 'title', 'meta', 'date', 'text', 'link'] as const

function ItemForm({ section, itemId }: { section: ExtraSection; itemId: string }) {
  const { edit, notify } = useWorkspace()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const info = extraInfo(section.type)
  const item = section.items.find((i) => i.id === itemId)
  const back = editSection(section.id)
  const first = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!item) navigate(back, { replace: true })
  }, [item, back, navigate])
  useEffect(() => {
    if (params.get('focus') !== 'media') first.current?.querySelector<HTMLElement>('input:not([type=file]), textarea')?.focus()
  }, [params])

  if (!item) return null
  const set = (patch: Partial<ExtraItem>) => edit((d) => ({ ...d, extras: patchItem(d.extras, section.id, itemId, patch) }))
  // Quotes read best with the words first, then who said them.
  const order = info.kind === 'quote' ? (['text', 'title', 'meta'] as const) : ITEM_FIELDS

  return (
    <form
      className="ed-pane"
      noValidate
      aria-label={`Edit ${info.item}`}
      onSubmit={(e) => {
        e.preventDefault()
        navigate(back)
      }}
    >
      <PanelHead back={back} backLabel={section.title || info.label} title={`Edit ${info.item}`} />
      <p className="ed-lede">Changes appear on your website as you type.</p>
      <div className="form-grid ed-form" ref={first}>
        {order.map((f) => {
          const label = info.fields[f]
          if (!label) return null
          if (f === 'media') return <ImageField key={f} label={label} value={item.media} optional={false} autoOpen={params.get('focus') === 'media'} onChange={(media: Media | null) => set({ media })} />
          const long = f === 'text'
          return (
            <label key={f} className={`form-field ${f === 'meta' || f === 'date' ? '' : 'form-span'}`}>
              <span>{label}</span>
              {long ? <textarea rows={info.kind === 'quote' ? 5 : 3} value={item.text} onChange={(e) => set({ text: e.target.value })} /> : <input type="text" inputMode={f === 'link' ? 'url' : undefined} value={item[f]} onChange={(e) => set({ [f]: e.target.value })} placeholder={f === 'link' ? (section.type === 'contact' ? 'name@example.com' : 'https://') : undefined} />}
            </label>
          )
        })}
      </div>
      {info.note && <p className="ed-add-note">{info.note}</p>}
      <div className="ed-form-actions">
        <ConfirmDelete
          label={`Delete ${info.item}`}
          what={`this ${info.item}`}
          onDelete={() => {
            edit((d) => ({ ...d, extras: removeItem(d.extras, section.id, itemId) }))
            notify(`Deleted from ${section.title || info.label}.`)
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

/* ------------------------------ One optional section ------------------------------ */

function SectionEditor({ section }: { section: ExtraSection }) {
  const { doc, edit, notify } = useWorkspace()
  const navigate = useNavigate()
  const template = activeTemplate(doc.site)
  const info = extraInfo(section.type)
  const page = pageSections(doc).find((s) => s.token === extraToken(section.id))!
  const allowed = TEMPLATE_OPTIONS[template].extraLayouts[info.kind]
  const layouts = allowed.map((id) => KIND_LAYOUTS[info.kind].find((l) => l.id === id)!).filter(Boolean)
  const set = (patch: Partial<ExtraSection>) => edit((d) => ({ ...d, extras: patchSection(d.extras, section.id, patch) }))
  const full = !canAddItem(section)

  const add = () => {
    if (full) return
    const item = blankItem()
    edit((d) => ({ ...d, extras: addItem(d.extras, section.id, item) }))
    navigate(editSectionItem(section.id, item.id) + (info.kind === 'media' ? '?focus=media' : ''))
  }

  return (
    <div className="ed-pane">
      <PanelHead back={EDIT.sections} backLabel="Sections" title={section.title || info.label}>
        {info.kind !== 'text' && (
          <span className="ed-count" aria-label={`${section.items.length} of ${MAX_EXTRA_ITEMS} items`}>
            {section.items.length}/{MAX_EXTRA_ITEMS}
          </span>
        )}
      </PanelHead>
      <p className="ed-lede">
        {info.label}: {info.description.charAt(0).toLowerCase() + info.description.slice(1)}
      </p>

      {section.hidden && (
        <p className="ed-flag">
          <EyeOff aria-hidden="true" strokeWidth={1.5} />
          <span>This section is hidden on your website.</span>
          <button type="button" className="text-btn" onClick={() => set({ hidden: false })}>
            Show it
          </button>
        </p>
      )}

      <label className="form-field">
        <span>Section title</span>
        <input value={section.title} onChange={(e) => set({ title: e.target.value })} placeholder={info.label} maxLength={40} />
      </label>

      {info.body && (
        <label className="form-field">
          <span>{info.body}</span>
          <textarea rows={info.kind === 'text' ? 8 : 3} value={section.text} onChange={(e) => set({ text: e.target.value })} placeholder={info.kind === 'text' ? 'Write here. Leave a blank line to start a new paragraph.' : 'A line to introduce this section'} />
        </label>
      )}

      {info.kind !== 'text' && (
        <Group title={`${info.label} items`} note={section.items.length > 1 ? 'Drag to change the order. The layout places them for you.' : undefined}>
          {section.items.length === 0 ? (
            <p className="ed-empty">Nothing here yet. This section appears on your website once it has something in it.</p>
          ) : (
            <Sortable items={section.items} label={`${info.label} items`} className="ed-entries" nameOf={(i) => itemLabel(i) || `Untitled ${info.item}`} onReorder={(ids) => edit((d) => ({ ...d, extras: orderItems(d.extras, section.id, ids) }))}>
              {(item, handle) => (
                <div className="ed-entry">
                  {handle}
                  {info.kind === 'media' ? <span className="ed-entry-thumb">{item.media?.src && <img src={item.media.src} alt="" />}</span> : <span className="ed-entry-n" aria-hidden="true" />}
                  <div className="ed-entry-main">
                    <h3>{itemLabel(item) || `Untitled ${info.item}`}</h3>
                    {(item.meta || item.date) && <p>{[item.meta, item.date].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <div className="ed-entry-actions">
                    <button type="button" className="btn btn-quiet ed-btn-sm" onClick={() => navigate(editSectionItem(section.id, item.id))} aria-label={`Edit ${itemLabel(item) || info.item}`}>
                      <Pencil aria-hidden="true" strokeWidth={1.5} /> Edit
                    </button>
                    <ConfirmDelete label="Delete" what={`this ${info.item}`} onDelete={() => edit((d) => ({ ...d, extras: removeItem(d.extras, section.id, item.id) }))} />
                  </div>
                </div>
              )}
            </Sortable>
          )}
          <div className="ed-add">
            <button type="button" className="btn btn-primary" disabled={full} onClick={add}>
              <Plus aria-hidden="true" strokeWidth={1.75} /> Add {info.item}
            </button>
            {full && (
              <p className="ed-add-note" role="status">
                This section is full at {MAX_EXTRA_ITEMS}. Delete one to add another.
              </p>
            )}
          </div>
        </Group>
      )}

      <Group title="Layout" note={`Layouts ${templateById(template)!.name} offers for this kind of section.`}>
        <Choices label="Section layout" choices={layouts} value={layoutFor(template, info.kind, section.layout)} onChange={(layout) => set({ layout })} />
      </Group>

      {info.note && <p className="ed-add-note">{info.note}</p>}

      <Group title="This section">
        <div className="ed-section-actions">
          <button type="button" className="btn btn-quiet ed-btn-sm" onClick={() => set({ hidden: !section.hidden })}>
            {section.hidden ? <Eye aria-hidden="true" strokeWidth={1.5} /> : <EyeOff aria-hidden="true" strokeWidth={1.5} />} {section.hidden ? 'Show' : 'Hide'}
          </button>
          <button
            type="button"
            className="btn btn-quiet ed-btn-sm"
            disabled={!canAddSection(doc.extras)}
            onClick={() => {
              edit((d) => copySection(d, pageSections(d).find((s) => s.token === page.token)!).doc)
              notify('Section duplicated. The copy sits just below this one.')
            }}
          >
            <Copy aria-hidden="true" strokeWidth={1.5} /> Duplicate
          </button>
          <ConfirmDelete
            label="Delete section"
            what="this section and everything in it"
            className="btn btn-quiet ed-btn-sm"
            onDelete={() => {
              edit((d) => deleteSection(d, pageSections(d).find((s) => s.token === page.token)!))
              notify('Section deleted. You can add it again from Add Section.')
              navigate(EDIT.sections)
            }}
          />
        </div>
      </Group>
    </div>
  )
}

/* ------------------------------ Add Section ------------------------------ */

function AddSection() {
  const { doc, edit } = useWorkspace()
  const navigate = useNavigate()
  const full = !canAddSection(doc.extras)

  const add = (type: ExtraSection['type']) => {
    if (full) return
    const section = newSection(type)
    edit((d) => ({ ...d, extras: addSection(d.extras, section) }))
    navigate(editSection(section.id))
  }

  return (
    <div className="ed-pane">
      <PanelHead back={EDIT.sections} backLabel="Sections" title="Add Section">
        <span className="ed-count" aria-label={`${doc.extras.length} of ${MAX_EXTRA_SECTIONS} optional sections`}>
          {doc.extras.length}/{MAX_EXTRA_SECTIONS}
        </span>
      </PanelHead>
      <p className="ed-lede">Optional sections sit alongside your seven pieces. Add only the ones that help tell your story.</p>
      {full && (
        <p className="ed-flag" role="status">
          You have {MAX_EXTRA_SECTIONS} optional sections, which is the most a Folio holds. Delete one to add another.
        </p>
      )}
      <ul className="ed-library">
        {EXTRA_TYPES.map((t) => {
          const have = doc.extras.filter((x) => x.type === t.type).length
          return (
            <li key={t.type}>
              <div>
                <h3>{t.label}</h3>
                <p>{t.description}</p>
                {have > 0 && <p className="ed-library-have">On your page{have > 1 ? ` (${have})` : ''}</p>}
              </div>
              <button type="button" className="btn btn-quiet ed-btn-sm" disabled={full} onClick={() => add(t.type)} aria-label={`Add ${t.label} section`}>
                <Plus aria-hidden="true" strokeWidth={1.75} /> Add
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ------------------------------ The page's sections ------------------------------ */

function SectionRow({ section, handle }: { section: PageSection; handle: React.ReactNode }) {
  const { doc, edit } = useWorkspace()
  const to = section.extra ? editSection(section.extra.id) : editCategory(leadCategory(doc, section))
  return (
    <div className="ed-sec" data-off={section.hidden || section.empty || undefined}>
      {handle}
      <Link to={to} className="ed-sec-main" aria-label={`Edit ${section.label}`}>
        <span className="ed-sec-name">{section.label}</span>
        <span className="ed-sec-detail">
          {section.kind === 'extra' ? section.detail : section.cats.length > 1 ? `${section.detail} from ${section.cats.length} pieces` : section.detail}
          {section.hidden ? ' · Hidden' : section.empty ? ' · Not shown until it has content' : ''}
        </span>
      </Link>
      <button type="button" className="icon-btn ed-icon" title={section.hidden ? 'Show on website' : 'Hide from website'} aria-label={`${section.hidden ? 'Show' : 'Hide'} ${section.label}`} aria-pressed={section.hidden} onClick={() => edit((d) => setSectionHidden(d, pageSections(d).find((s) => s.token === section.token)!, !section.hidden))}>
        {section.hidden ? <EyeOff aria-hidden="true" strokeWidth={1.5} /> : <Eye aria-hidden="true" strokeWidth={1.5} />}
      </button>
      <Link to={to} className="icon-btn ed-icon" aria-hidden="true" tabIndex={-1}>
        <ChevronRight strokeWidth={1.5} />
      </Link>
    </div>
  )
}

function SectionsHome() {
  const { doc, edit } = useWorkspace()
  const template = activeTemplate(doc.site)
  const meta = templateById(template)!
  const options = TEMPLATE_OPTIONS[template]
  const style = resolveStyle(template, styleFor(doc.site, template))
  const sections = pageSections(doc)
  const set = (patch: Parameters<typeof withStyle>[1]) => edit((d) => ({ ...d, site: withStyle(d.site, patch, template) }))

  return (
    <div className="ed-pane">
      <PanelHead title="Sections" />
      <p className="ed-lede">Your page from top to bottom. Drag a section to move it, or drag it in the website view.</p>

      <div className="ed-page">
        <Link to={editCategory('about')} className="ed-sec ed-sec-fixed">
          <span className="ed-grip" aria-hidden="true">
            <Lock strokeWidth={1.5} />
          </span>
          <span className="ed-sec-main">
            <span className="ed-sec-name">Opening</span>
            <span className="ed-sec-detail">{options.opening}</span>
          </span>
          <ChevronRight aria-hidden="true" strokeWidth={1.5} />
        </Link>

        <Sortable items={sections} label="Sections of your page" nameOf={(s) => s.label} onReorder={(ids) => edit((d) => setOrder(d, ids))}>
          {(s, handle) => <SectionRow section={s} handle={handle} />}
        </Sortable>

        <div className="ed-sec ed-sec-fixed">
          <span className="ed-grip" aria-hidden="true">
            <Lock strokeWidth={1.5} />
          </span>
          <span className="ed-sec-main">
            <span className="ed-sec-name">Closing</span>
            <span className="ed-sec-detail">{meta.name}’s closing page, with your name</span>
          </span>
        </div>
      </div>

      <div className="ed-add">
        <Link to={ADD_SECTION} className="btn btn-primary">
          <Plus aria-hidden="true" strokeWidth={1.75} /> Add Section
        </Link>
        <p className="ed-add-note">Gallery, Certifications, Publications, Contact and more. {style.order && <button type="button" className="text-btn" onClick={() => set({ order: null })}>Reset to {meta.name} order</button>}</p>
      </div>

      {options.projects && (
        <Group title="Project layout" note="Where the picture sits in each project.">
          <Choices label="Project layout" choices={options.projects} value={style.projects} onChange={(projects) => set({ projects })} />
        </Group>
      )}
      {options.nav && (
        <Group title="Navigation">
          <Switch label={options.nav} note="Links to each section while a visitor scrolls." checked={style.nav} onChange={(nav) => set({ nav })} />
        </Group>
      )}
      <p className="ed-add-note">
        {sections.some((s) => s.cats.length > 1) && `${meta.name} presents some pieces together: ${sections.filter((s) => s.cats.length > 1).map((s) => categoriesIn(s)).join('; ')}. `}
        Your seven pieces can be hidden but not deleted.
      </p>
    </div>
  )
}

/** Sections: the page's structure, the Add Section library, and each optional section's editor. */
export function SectionsPanel() {
  const { a, b: sectionId, c: itemId } = useParams()
  const { doc } = useWorkspace()
  const navigate = useNavigate()
  const section = a === 'x' ? doc.extras.find((x) => x.id === sectionId) : undefined

  useEffect(() => {
    if (a === 'x' && !section) navigate(EDIT.sections, { replace: true })
  }, [a, section, navigate])

  if (a === 'add') return <AddSection />
  if (section && itemId) return <ItemForm key={itemId} section={section} itemId={itemId} />
  if (section) return <SectionEditor key={section.id} section={section} />
  return <SectionsHome />
}
