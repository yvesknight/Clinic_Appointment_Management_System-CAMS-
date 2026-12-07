import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const navItems = {
  Admin: [
    { to: '/admin/dashboard',             icon: 'bi-speedometer2',    label: 'Dashboard' },
    { to: '/admin/doctors',               icon: 'bi-person-badge',     label: 'Doctors' },
    { to: '/admin/patients',              icon: 'bi-people',           label: 'Patients' },
    { to: '/admin/specializations',       icon: 'bi-bookmark-star',    label: 'Specializations' },
    { to: '/admin/consultation-services', icon: 'bi-clipboard2-pulse', label: 'Services' },
    { to: '/admin/reports',               icon: 'bi-bar-chart-line',   label: 'Reports' },
  ],
  Doctor: [
    { to: '/doctor/dashboard',    icon: 'bi-speedometer2',  label: 'Dashboard' },
    { to: '/doctor/appointments', icon: 'bi-calendar-check', label: 'Appointments' },
    { to: '/doctor/schedules',    icon: 'bi-clock',          label: 'My Availability' },
    { to: '/doctor/profile',      icon: 'bi-person-circle',  label: 'Profile' },
  ],
  Patient: [
    { to: '/patient/dashboard',            icon: 'bi-speedometer2',  label: 'Dashboard' },
    { to: '/patient/find-doctors',         icon: 'bi-search',         label: 'Find Doctors' },
    { to: '/patient/appointments',         icon: 'bi-calendar-check', label: 'Appointments' },
    { to: '/patient/appointments/history', icon: 'bi-clock-history',  label: 'History' },
    { to: '/patient/profile',              icon: 'bi-person-circle',  label: 'Profile' },
  ],
  SuperAdmin: [
    { to: '/superadmin/doctors', icon: 'bi-shield-check', label: 'Approve Doctors' },
  ],
}

const sidebarStyles = `
  .modern-sidebar {
    width: 260px;
    min-height: 100vh;
    border-color: #eef0f4 !important;
  }
  .modern-sidebar .brand-icon {
    width: 36px;
    height: 36px;
  }
  .modern-sidebar .tracking-tight {
    letter-spacing: -0.02em;
  }
  .modern-sidebar .section-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .modern-sidebar .modern-nav-link {
    color: #475569;
    font-size: 0.9rem;
    font-weight: 500;
    transition: all 0.15s ease-in-out;
  }
  .modern-sidebar .modern-nav-link:hover {
    background-color: #f8fafc;
    color: #0f172a;
  }
  .modern-sidebar .modern-nav-link.active {
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
  }
  .modern-sidebar .modern-nav-link.active i {
    color: #2563eb;
  }
  .modern-sidebar .user-avatar {
    width: 34px;
    height: 34px;
    font-size: 0.8rem;
  }
  .modern-sidebar .hover-danger:hover {
    color: #dc2626 !important;
  }
`

export default function Sidebar() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const mainItems = navItems[session?.role] ?? []

  const initials = session?.fullName
    ? session.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U'

  return (
    <>
      <style>{sidebarStyles}</style>

      <aside className="sidebar modern-sidebar flex-shrink-0 d-flex flex-column bg-white border-end">
        {/* Brand Header */}
        <div className="d-flex align-items-center gap-2 px-4 py-4">
          <div className="brand-icon d-flex align-items-center justify-content-center rounded-3 bg-primary bg-opacity-10 text-primary">
            <i className="bi bi-hospital fs-5" />
          </div>
          <span className="fw-bold fs-5 text-dark tracking-tight">ClinicApp</span>
        </div>

        {/* Navigation Sections */}
        <div className="flex-grow-1 px-3 overflow-auto">
          <div className="section-label px-3 mb-2">Menu</div>
          <ul className="nav flex-column gap-1 mb-4">
            {mainItems.map(({ to, icon, label }) => (
              <li className="nav-item" key={to}>
                <NavLink
                  to={to}
                  end
                  className={({ isActive }) =>
                    `modern-nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-3 text-decoration-none ${
                      isActive ? 'active' : ''
                    }`
                  }
                >
                  <i className={`bi ${icon} fs-6`} />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="section-label px-3 mb-2">Account</div>
          <ul className="nav flex-column gap-1">
            <li className="nav-item">
              <NavLink
                to="/security"
                end
                className={({ isActive }) =>
                  `modern-nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-3 text-decoration-none ${
                    isActive ? 'active' : ''
                  }`
                }
              >
                <i className="bi bi-shield-lock fs-6" />
                <span>Security</span>
              </NavLink>
            </li>
          </ul>
        </div>

        {/* Bottom User Card & Logout */}
        <div className="p-3 border-top">
          <div className="d-flex align-items-center justify-content-between p-2 rounded-3 bg-light">
            <div className="d-flex align-items-center gap-2 overflow-hidden">
              <div className="user-avatar rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-semibold flex-shrink-0">
                {initials}
              </div>
              <div className="overflow-hidden">
                <div className="fw-semibold text-dark small text-truncate">
                  {session?.fullName || 'User'}
                </div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {session?.role}
                </div>
              </div>
            </div>

            <button
              type="button"
              title="Logout"
              className="btn btn-sm btn-link text-muted hover-danger p-1 ms-1"
              onClick={() => navigate('/logout')}
            >
              <i className="bi bi-box-arrow-right fs-5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}