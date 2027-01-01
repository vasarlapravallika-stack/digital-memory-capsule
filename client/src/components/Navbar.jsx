import { useState } from 'react'
import { CapsuleLogo, LogoutIcon, PlusIcon } from './Icons'
import NotificationCenter from './NotificationCenter'

export default function Navbar({
  user,
  reminders = [],
  now,
  onNavigate,
  onCreateCapsule,
  onDismissReminder,
  onMarkAllRemindersRead,
  onLogout,
  dataMode,
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  const initials = user?.name
    ? user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('')
    : 'MC'

  const handleNav = (view) => {
    setMenuOpen(false)
    onNavigate(view)
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => handleNav(user ? 'dashboard' : 'landing')}
          aria-label="Go to Digital Memory Capsule home"
        >
          <span className="brand-mark">
            <CapsuleLogo size={20} />
          </span>
          <span className="brand-text">
            <strong>Memory Capsule</strong>
            <small>{dataMode}</small>
          </span>
        </button>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          <span className={menuOpen ? 'burger open' : 'burger'}>
            <i />
            <i />
            <i />
          </span>
        </button>

        <nav className={`nav-actions ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
          {user ? (
            <>
              <NotificationCenter
                reminders={reminders}
                now={now}
                onDismiss={onDismissReminder}
                onMarkAllRead={onMarkAllRemindersRead}
                onOpenDashboard={() => handleNav('dashboard')}
              />

              <div className="user-pill">
                <span className="user-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span className="user-info">
                  <strong>{user.name}</strong>
                  <small>{user.isDemo ? 'Demo Vault' : user.email}</small>
                </span>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setMenuOpen(false)
                  onCreateCapsule()
                }}
              >
                <PlusIcon size={16} />
                <span>Create Capsule</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setMenuOpen(false)
                  onLogout()
                }}
              >
                <LogoutIcon size={16} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-text" onClick={() => handleNav('landing')}>
                Home
              </button>
              <button type="button" className="btn btn-soft" onClick={() => handleNav('login')}>
                Sign In
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleNav('register')}>
                Create Account
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
