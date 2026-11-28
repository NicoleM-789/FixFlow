// src/Shell.jsx
import { Icon } from './icons.jsx'
import { ROLES, HOSTEL_NAME } from './data.js'

function Brand() {
  return (
    <span className="brand">
      FixFlow
      <span className="brand__dot" aria-hidden="true" />
    </span>
  )
}

function RoleButtons({ role, onRoleChange, variant }) {
  return (
    <>
      {ROLES.map((r) => (
        <button
          key={r.id}
          type="button"
          className={`role-btn role-btn--${variant}${r.id === role ? ' is-active' : ''}`}
          aria-pressed={r.id === role}
          onClick={() => onRoleChange(r.id)}
        >
          {r.label}
        </button>
      ))}
    </>
  )
}

function Shell({
  role,
  onRoleChange,
  nav,
  view,
  onNavigate,
  workspaceLabel,
  breadcrumb,
  profile,
  identity,
  mobileMeta,
  hostelNote,
  children,
}) {
  return (
    <div className="app">
      {/* Mobile: dark demo role bar */}
      <div className="demo-bar">
        <span className="mono demo-bar__label">DEMO</span>
        <RoleButtons role={role} onRoleChange={onRoleChange} variant="bar" />
      </div>

      {/* Desktop: sidebar */}
      <aside className="sidebar">
        <div className="sidebar__brand">
          <Brand />
          <p className="mono sidebar__tagline">HOSTEL REPAIR, SIMPLIFIED.</p>
        </div>

        <p className="mono sidebar__section">{workspaceLabel}</p>

        <nav className="side-nav">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`side-nav__item${item.id === view ? ' is-active' : ''}`}
              aria-current={item.id === view ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon name={item.icon} size={21} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar__bottom">
          <div className="sidebar__note">
            <p className="mono">{HOSTEL_NAME.toUpperCase()}</p>
            <p className="sidebar__note-title">{hostelNote}</p>
            <p className="sidebar__note-sub">Campus maintenance</p>
          </div>

          {identity && (
            <div className="sidebar__identity">
              <label className="mono" htmlFor="identity-desktop">
                DEMO: VIEWING AS
              </label>
              <select
                id="identity-desktop"
                className="identity-select"
                value={identity.value}
                onChange={(e) => identity.onChange(e.target.value)}
              >
                {identity.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="sidebar__profile">
            <p className="sidebar__profile-name">{profile.name}</p>
            <p className="sidebar__profile-caption">{profile.caption}</p>
          </div>
        </div>
      </aside>

      <div className="main-col">
        {/* Desktop: top bar */}
        <header className="topbar">
          <div>
            <p className="topbar__title">{HOSTEL_NAME}</p>
            <p className="topbar__crumb">{breadcrumb}</p>
          </div>
          <div className="topbar__roles">
            <span className="mono">DEMO ROLE</span>
            <RoleButtons role={role} onRoleChange={onRoleChange} variant="top" />
          </div>
        </header>

        {/* Mobile: header */}
        <header className="m-header">
          <Brand />
          <div className="m-meta">
            {identity ? (
              <select
                aria-label="Demo user"
                className="identity-select identity-select--inline"
                value={identity.value}
                onChange={(e) => identity.onChange(e.target.value)}
              >
                {identity.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.mobileLabel}
                  </option>
                ))}
              </select>
            ) : (
              <span className="mono">{mobileMeta.left}</span>
            )}
            <span className="mono">{mobileMeta.right}</span>
          </div>
        </header>

        <main className="content">{children}</main>
      </div>

      {/* Mobile: bottom navigation (only when there is more than one item) */}
      {nav.length > 1 && (
        <nav className="bottom-nav">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav__item${item.id === view ? ' is-active' : ''}`}
              aria-current={item.id === view ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <Icon name={item.icon} size={22} />
              <span>{item.shortLabel || item.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

export default Shell