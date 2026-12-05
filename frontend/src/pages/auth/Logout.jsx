import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Alert from '../../components/shared/Alert'

export default function Logout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    await logout()
    navigate('/login', { replace: true, state: { message: 'You have been signed out.' } })
  }

  return (
    <main className="auth-wrapper">
      <section className="auth-card card p-4 p-md-5 text-center" aria-labelledby="logout-title">
        <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-box-arrow-right" /></div>
        <p className="auth-eyebrow">MediQueue Clinic</p>
        <h1 className="h3 fw-bold" id="logout-title">Sign out?</h1>
        <p className="text-muted">You can safely end this session on this device.</p>
        <Alert type="info" message="Your session will be invalidated when you sign out." />
        <button className="btn btn-primary w-100" disabled={loading} onClick={handleLogout} type="button">
          {loading ? <><span className="spinner-border spinner-border-sm me-2" />Signing out…</> : 'Sign out'}
        </button>
        <button className="btn btn-link mt-2" onClick={() => navigate(-1)} type="button">Stay signed in</button>
      </section>
    </main>
  )
}
