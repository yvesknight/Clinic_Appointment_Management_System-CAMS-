import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import Alert from '../../components/shared/Alert'

const roleRedirect = {
  Admin:      '/admin/dashboard',
  SuperAdmin: '/superadmin/doctors',
  Doctor:     '/doctor/dashboard',
  Patient:    '/patient/dashboard',
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [form, setForm]     = useState({ email: '', password: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await authService.login(form.email, form.password)
      login(data)
      navigate(roleRedirect[data.role] ?? '/')
    } catch (err) {
      setError(err.response?.data?.error ?? 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card card p-4 p-md-5">
        <div className="text-center mb-4">
          <i className="bi bi-hospital fs-1 text-primary" />
          <h4 className="fw-bold mt-2">Clinic Appointment System</h4>
          <p className="text-muted small">Sign in to your account</p>
        </div>

        <Alert message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Email address</label>
            <input
              type="email"
              name="email"
              className="form-control"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
              autoFocus
            />
          </div>

          <div className="mb-4">
            <label className="form-label fw-semibold">Password</label>
            <input
              type="password"
              name="password"
              className="form-control"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100"
            disabled={loading}
          >
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" />Signing in…</>
              : 'Sign In'
            }
          </button>
        </form>

        <p className="text-center text-muted small mt-4 mb-0">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-primary fw-semibold">Register</Link>
        </p>
      </div>
    </div>
  )
}
