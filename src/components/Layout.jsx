import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard',   label: 'Dashboard',         icon: '⊞' },
  { to: '/detection',   label: 'MRI Detection',     icon: '🔬' },
  { to: '/diet',        label: 'Diet Planning',      icon: '🥗' },
  { to: '/progression', label: 'Progression',       icon: '📈' },
  { to: '/reports',     label: 'My Reports',         icon: '📄' },
  { to: '/training',    label: 'Model Training',    icon: '🧬' },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-brain">🧠</span>
          <div>
            <span className="logo-name">VascuDetect</span>
            <span className="logo-sub">AI System</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role === 'admin' ? 'Administrator' : 'Patient'}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>⏻ Logout</button>
        </div>
      </aside>

      <div className="layout-main">
        <header className="topbar">
          <div className="topbar-title">
            {NAV_ITEMS.find(n => window.location.pathname.startsWith(n.to))?.label || 'VascuDetect AI'}
          </div>
          <div className="topbar-user">
            <span className="topbar-avatar">{user?.name?.[0]?.toUpperCase()}</span>
            <span>{user?.name}</span>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  )
}
