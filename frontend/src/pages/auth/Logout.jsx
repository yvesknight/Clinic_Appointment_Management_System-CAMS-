import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const logoutStyles = `
  .minimal-auth-page {
    min-height: 100vh;
    background-color: #f8fafc;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2.5rem 1rem;
  }
  .minimal-auth-card {
    width: 100%;
    max-width: 420px;
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 18px;
    padding: 2.25rem;
    box-shadow: 0 4px 24px rgba(15, 23, 42, 0.03);
  }
  .brand-badge {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background-color: #fef2f2;
    color: #dc2626;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.2rem;
  }
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .session-box {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 0.85rem 1rem;
  }
  .user-chip-avatar {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background-color: #eff6ff;
    color: #2563eb;
    font-size: 0.78rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .btn-logout-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 500;
    padding: 0.7rem 1.25rem;
    transition: background-color 0.15s ease;
  }
  .btn-logout-minimal:hover:not(:disabled) {
    background-color: #dc2626;
    color: #ffffff;
  }
  .btn-logout-minimal:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .btn-stay-minimal {
    background-color: #ffffff;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    font-size: 0.88rem;
    font-weight: 500;
    padding: 0.65rem 1.25rem;
    transition: all 0.15s ease;
  }
  .btn-stay-minimal:hover:not(:disabled) {
    background-color: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
  }
  .btn-stay-minimal:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

export default function Logout() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    await logout()
    navigate('/login', {
      replace: true,
      state: { message: 'You have been signed out.' },
    })
  }

  const initials =
    session?.fullName
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'MQ'

  return (
    <main className="minimal-auth-page">
      <style>{logoutStyles}</style>

      <section
        className="minimal-auth-card text-center"
        aria-labelledby="logout-title"
      >
        {/* Header */}
        <div className="mb-4">
          <div className="brand-badge mb-3" aria-hidden="true">
            <i className="bi bi-box-arrow-right" />
          </div>
          <div className="micro-label mb-1">MediQueue Clinic</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="logout-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            Sign out of your account?
          </h1>
          <p className="text-muted small mb-0">
            Your active session on this device will be ended immediately.
          </p>
        </div>

        {/* Active Session Context Pill */}
        {session?.email && (
          <div className="session-box d-flex align-items-center gap-3 text-start mb-4">
            <div className="user-chip-avatar">{initials}</div>
            <div className="overflow-hidden flex-grow-1">
              {session.fullName && (
                <div className="fw-semibold text-dark small text-truncate">
                  {session.fullName}
                </div>
              )}
              <div
                className="text-muted text-truncate"
                style={{ fontSize: '0.78rem' }}
              >
                {session.email}
              </div>
            </div>
            {session.role && (
              <span
                className="badge rounded-pill bg-white text-muted border fw-medium"
                style={{ fontSize: '0.68rem' }}
              >
                {session.role}
              </span>
            )}
          </div>
        )}

        {/* Dual Action Controls */}
        <div className="d-flex flex-column gap-2">
          <button
            className="btn-logout-minimal w-100"
            disabled={loading}
            onClick={handleLogout}
            type="button"
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Signing out…
              </>
            ) : (
              'Sign out'
            )}
          </button>

          <button
            className="btn-stay-minimal w-100"
            disabled={loading}
            onClick={() => navigate(-1)}
            type="button"
          >
            Stay signed in
          </button>
        </div>
      </section>
    </main>
  )
}