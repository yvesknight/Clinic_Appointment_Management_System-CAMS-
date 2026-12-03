import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'

const navItems = {
  Admin: [
    { to: '/admin/dashboard',              icon: 'bi-speedometer2',     label: 'Dashboard' },
    { to: '/admin/doctors',                icon: 'bi-person-badge',      label: 'Doctors' },
    { to: '/admin/patients',               icon: 'bi-people',            label: 'Patients' },
    { to: '/admin/specializations',        icon: 'bi-bookmark-star',     label: 'Specializations' },
    { to: '/admin/consultation-services',  icon: 'bi-clipboard2-pulse',  label: 'Services' },
    { to: '/admin/reports',                icon: 'bi-bar-chart-line',    label: 'Reports' },
  ],
  Doctor: [
    { to: '/doctor/dashboard',     icon: 'bi-speedometer2',  label: 'Dashboard' },
    { to: '/doctor/appointments',  icon: 'bi-calendar-check', label: 'Appointments' },
    { to: '/doctor/schedules',     icon: 'bi-clock',          label: 'My Schedule' },
    { to: '/doctor/unavailability',icon: 'bi-calendar-x',     label: 'Unavailability' },
    { to: '/doctor/profile',       icon: 'bi-person-circle',  label: 'Profile' },
  ],
  Patient: [
    { to: '/patient/dashboard',       icon: 'bi-speedometer2',   label: 'Dashboard' },
    { to: '/patient/find-doctors',    icon: 'bi-search',          label: 'Find Doctors' },
    { to: '/patient/appointments',    icon: 'bi-calendar-check',  label: 'Appointments' },
    { to: '/patient/appointments/history', icon: 'bi-clock-history', label: 'History' },
    { to: '/patient/profile',         icon: 'bi-person-circle',   label: 'Profile' },
  ],
  SuperAdmin: [
    { to: '/superadmin/doctors', icon: 'bi-shield-check', label: 'Approve Doctors' },
  ],
}

export default function Sidebar() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()

  const items = navItems[session?.role] ?? []

  async function handleLogout() {
    try { await authService.logout() } catch { /* ignore */ }
    logout()
    navigate('/login')
  }

  return (
    <nav className="sidebar d-flex flex-column p-2 shadow">
      {/* Brand */}
      <div className="px-3 py-4 border-bottom border-secondary">
        <i className="bi bi-hospital me-2 text-primary fs-5" />
        <span className="fw-bold text-white">ClinicApp</span>
      </div>

      {/* Role badge */}
      <div className="px-3 py-2 mb-1">
        <small className="text-muted text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.08em' }}>
          {session?.role}
        </small>
        <div className="text-white fw-semibold small mt-1 text-truncate">{session?.fullName}</div>
      </div>

      {/* Nav links */}
      <ul className="nav flex-column flex-grow-1">
        {items.map(({ to, icon, label }) => (
          <li className="nav-item" key={to}>
            <NavLink
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <i className={`bi ${icon} me-2`} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>

      {/* Logout */}
      <div className="p-2 border-top border-secondary">
        <button
          className="btn btn-sm btn-outline-danger w-100"
          onClick={handleLogout}
        >
          <i className="bi bi-box-arrow-right me-2" />
          Logout
        </button>
      </div>
    </nav>
  )
}
