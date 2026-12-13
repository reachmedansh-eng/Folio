import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronDown, LogOut, Moon, Sun, Upload, X } from 'lucide-react'
import { ROUTES } from '../../routes'
import { RESOURCES } from '../data/catalog'
import { useWorkspace, type Profile, type Theme } from '../store'
import { Avatar, PageHeader } from '../components/primitives'
import { BackLink } from './core'
import { signOut } from '../../auth/actions'

/* ============================ Tips & Resources ============================ */
export function ResourcesView() {
  const [params] = useSearchParams()
  const [openId, setOpenId] = useState<string | null>(params.get('r'))
  useEffect(() => setOpenId(params.get('r')), [params])
  return (
    <div className="view">
      <PageHeader back={<BackLink />} title="Tips & Resources" description="Short guides for building a Folio that tells your story well." />
      <ul className="resource-list">
        {RESOURCES.map((r) => {
          const open = openId === r.id
          return (
            <li key={r.id} className="panel resource" data-open={open || undefined}>
              <button type="button" className="resource-head" aria-expanded={open} aria-controls={`res-${r.id}`} onClick={() => setOpenId(open ? null : r.id)}>
                <span>
                  <span className="resource-title">{r.title}</span>
                  <span className="resource-summary">{r.summary}</span>
                </span>
                <span className="resource-time">{r.minutes} min</span>
                <ChevronDown aria-hidden="true" strokeWidth={1.5} className="resource-chevron" />
              </button>
              <div id={`res-${r.id}`} className="resource-body" hidden={!open}>
                {r.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ================================ Profile ================================ */
export function ProfileView() {
  const { workspace, dispatch, notify, synced, upload } = useWorkspace()
  const [draft, setDraft] = useState<Profile>(workspace.profile)
  const [interest, setInterest] = useState('')
  const [nameError, setNameError] = useState(false)
  const [photoNote, setPhotoNote] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(workspace.profile)

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setDraft((d) => ({ ...d, [k]: e.target.value }))
    if (k === 'fullName') setNameError(false)
  }
  const addInterest = () => {
    const v = interest.trim()
    if (v && !draft.interests.includes(v)) setDraft((d) => ({ ...d, interests: [...d.interests, v] }))
    setInterest('')
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.fullName.trim()) {
      setNameError(true)
      return
    }
    dispatch({ type: 'profile/update', patch: { ...draft, fullName: draft.fullName.trim() } })
    notify('Profile saved.')
  }

  return (
    <div className="view">
      <PageHeader back={<BackLink />} title="Profile" description={synced ? 'How you appear on your Folio.' : 'How you appear on your Folio. Changes are kept for this session in the prototype.'} />
      <form className="profile-form" onSubmit={save} noValidate>
        <section className="panel profile-photo" aria-labelledby="photo-title">
          <h2 id="photo-title" className="panel-title panel-title-sm">
            Profile picture
          </h2>
          <Avatar src={draft.avatar} preset={draft.avatarPreset} size={132} label="Current profile picture" />
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="sr-only"
            id="avatar-upload"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setPhotoNote('Uploading…')
              void upload(f).then((r) => {
                if ('error' in r) return setPhotoNote(r.error)
                setPhotoNote(null)
                setDraft((d) => ({ ...d, avatar: r.src }))
              })
            }}
          />
          <div className="photo-actions">
            <button type="button" className="btn btn-quiet" onClick={() => file.current?.click()}>
              <Upload aria-hidden="true" strokeWidth={1.5} /> Upload photo
            </button>
            {draft.avatar && (
              <button type="button" className="btn btn-text" onClick={() => setDraft((d) => ({ ...d, avatar: null }))}>
                Use default
              </button>
            )}
          </div>
          {!draft.avatar && (
            <div className="segmented" role="radiogroup" aria-label="Default picture">
              {(['male', 'female'] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={draft.avatarPreset === v} className="segment" onClick={() => setDraft((d) => ({ ...d, avatarPreset: v }))}>
                  {v === 'male' ? 'Male' : 'Female'}
                </button>
              ))}
            </div>
          )}
          <p className="fine-print" role="status">
            {photoNote ?? (synced ? 'JPG, PNG, WebP, GIF or AVIF, up to 5 MB.' : 'Photos stay in this browser tab until uploads are connected.')}
          </p>
        </section>

        <section className="panel" aria-labelledby="about-title">
          <h2 id="about-title" className="panel-title panel-title-sm">
            About you
          </h2>
          <div className="form-grid">
            <label className="form-field">
              <span>Full name</span>
              <input value={draft.fullName} onChange={set('fullName')} autoComplete="name" aria-invalid={nameError || undefined} aria-describedby={nameError ? 'name-err' : undefined} />
              {nameError && (
                <em id="name-err" className="form-error">
                  Enter your name.
                </em>
              )}
            </label>
            <label className="form-field">
              <span>Email</span>
              <input value={draft.email} readOnly aria-readonly="true" />
            </label>
            <label className="form-field">
              <span>School or university</span>
              <input value={draft.school} onChange={set('school')} placeholder="e.g. Westbrook Academy" autoComplete="organization" />
            </label>
            <label className="form-field">
              <span>Year or level</span>
              <input value={draft.year} onChange={set('year')} placeholder="e.g. Year 12" />
            </label>
            <label className="form-field">
              <span>Location</span>
              <input value={draft.location} onChange={set('location')} placeholder="e.g. Mumbai, India" />
            </label>
            <label className="form-field">
              <span>Role</span>
              <input value={draft.role} onChange={set('role')} />
            </label>
            <label className="form-field form-span">
              <span>Bio</span>
              <textarea rows={4} value={draft.bio} onChange={set('bio')} placeholder="A few sentences about who you are and what you care about." maxLength={400} />
              <small className="form-hint">{draft.bio.length}/400</small>
            </label>
            <div className="form-field form-span">
              <label htmlFor="interest-input">Interests</label>
              <div className="chip-input">
                {draft.interests.map((i) => (
                  <span key={i} className="chip">
                    {i}
                    <button type="button" aria-label={`Remove ${i}`} onClick={() => setDraft((d) => ({ ...d, interests: d.interests.filter((x) => x !== i) }))}>
                      <X aria-hidden="true" strokeWidth={1.75} />
                    </button>
                  </span>
                ))}
                <input
                  id="interest-input"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      addInterest()
                    }
                  }}
                  onBlur={addInterest}
                  placeholder={draft.interests.length ? 'Add another' : 'Type an interest and press Enter'}
                />
              </div>
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-text" disabled={!dirty} onClick={() => setDraft(workspace.profile)}>
              Discard changes
            </button>
            <button type="submit" className="btn btn-primary" disabled={!dirty}>
              Save profile
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}

/* ================================ Settings ================================ */
export function ThemeSwitch() {
  const { theme, setTheme } = useWorkspace()
  const options: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
  ]
  return (
    <div className="segmented" role="radiogroup" aria-label="Appearance">
      {options.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button" role="radio" aria-checked={theme === value} className="segment" onClick={() => setTheme(value)}>
          <Icon aria-hidden="true" strokeWidth={1.5} /> {label}
        </button>
      ))}
    </div>
  )
}

export function SettingsView() {
  const navigate = useNavigate()
  const { workspace } = useWorkspace()
  return (
    <div className="view">
      <PageHeader back={<BackLink />} title="Settings" />
      <div className="settings">
        <section className="panel settings-group" aria-labelledby="appearance">
          <div>
            <h2 id="appearance" className="panel-title panel-title-sm">
              Appearance
            </h2>
            <p className="panel-sub">Dark is Folio’s default. Your choice is kept for this session.</p>
          </div>
          <ThemeSwitch />
        </section>

        <section className="panel settings-group" aria-labelledby="account">
          <div>
            <h2 id="account" className="panel-title panel-title-sm">
              Account
            </h2>
            <p className="panel-sub">Signed in as {workspace.profile.email}. Password and email changes arrive with Folio’s backend.</p>
          </div>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={async () => {
              await signOut()
              navigate(ROUTES.credentials, { replace: true })
            }}
          >
            <LogOut aria-hidden="true" strokeWidth={1.5} /> Sign out
          </button>
        </section>

        <section className="panel settings-group" aria-labelledby="notif">
          <div>
            <h2 id="notif" className="panel-title panel-title-sm">
              Notifications
            </h2>
            <p className="panel-sub">Email and in-app notification preferences will live here.</p>
          </div>
          <span className="badge">Coming soon</span>
        </section>
      </div>
    </div>
  )
}
