import { appPath } from '../../lib/appPath'
import { Link, NavLink } from 'react-router-dom'
import { FileText, House, LayoutGrid, Moon, PencilLine, Settings, Sun, User, X, type LucideIcon } from 'lucide-react'
import { ROUTES } from '../../routes'
import { useWorkspace } from '../store'
import { Avatar } from './primitives'

interface NavItemProps {
  to: string
  icon: LucideIcon
  label: string
  end?: boolean
  onNavigate?: () => void
}

export function NavItem({ to, icon: Icon, label, end, onNavigate }: NavItemProps) {
  return (
    <NavLink to={to} end={end} className="nav-item" onClick={onNavigate} title={label}>
      <Icon aria-hidden="true" strokeWidth={1.5} />
      <span className="nav-label">{label}</span>
    </NavLink>
  )
}

export function ProfileBlock({ onNavigate }: { onNavigate?: () => void }) {
  const { workspace } = useWorkspace()
  const { fullName, role, avatar, avatarPreset } = workspace.profile
  return (
    <Link to={ROUTES.profile} className="profile-block" onClick={onNavigate} aria-label={`${fullName}, ${role}. Open profile`}>
      <Avatar src={avatar} preset={avatarPreset} label={`${fullName}’s profile picture`} />
      <span className="profile-name">{fullName}</span>
      <span className="profile-role">{role}</span>
    </Link>
  )
}

function ThemeButton() {
  const { theme, setTheme } = useWorkspace()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className="icon-btn theme-btn" onClick={() => setTheme(next)} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {theme === 'dark' ? <Sun aria-hidden="true" strokeWidth={1.5} /> : <Moon aria-hidden="true" strokeWidth={1.5} />}
    </button>
  )
}

/** Left navigation: wordmark, profile, five destinations, Settings at the foot. My Folio is the website; Edit My Folio is the editor. */
export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      <div className="sidebar-scrim" data-open={open || undefined} onClick={onClose} aria-hidden="true" />
      <aside className="sidebar" data-open={open || undefined} aria-label="Dashboard">
        <div className="sidebar-top">
          <Link to={ROUTES.dashboard} className="sidebar-mark" onClick={onClose} aria-label="Folio home">
            <img src={appPath(appPath('/brand/wordmark.png'))} alt="Folio" width={187} height={79} />
          </Link>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
            <X strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <ProfileBlock onNavigate={onClose} />

        <nav className="sidebar-nav" aria-label="Primary">
          <NavItem to={ROUTES.dashboard} end icon={House} label="Home" onNavigate={onClose} />
          <NavItem to={ROUTES.folio} icon={FileText} label="My Folio" onNavigate={onClose} />
          <NavItem to={ROUTES.edit} icon={PencilLine} label="Edit My Folio" onNavigate={onClose} />
          <NavItem to={ROUTES.templates} icon={LayoutGrid} label="Templates" onNavigate={onClose} />
          <NavItem to={ROUTES.profile} icon={User} label="Profile" onNavigate={onClose} />
        </nav>

        <div className="sidebar-foot">
          <NavItem to={ROUTES.settings} icon={Settings} label="Settings" onNavigate={onClose} />
          <ThemeButton />
        </div>
      </aside>
    </>
  )
}
