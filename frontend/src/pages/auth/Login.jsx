
import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [error, setError] = useState('')
  const [message, setMessage] = useState(
    location.state?.message ?? ''
  )
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await authService.login(
        form.email.trim(),
        form.password
      )

      if (data.requiresMfa) {
        if (!data.mfaChallengeToken) {
          setError(
            'The verification challenge could not be started. Please try again.'
          )
          return
        }

        navigate('/mfa/verify', {
          replace: true,
          state: {
            challengeToken: data.mfaChallengeToken,
          },
        })

        return
      }

      if (data.requiresMfaEnrollment) {
        if (!data.enrollmentToken) {
          setError(
            'MFA enrollment could not be started. Please try again.'
          )
          return
        }

        navigate('/mfa/enroll', {
          replace: true,
          state: {
            enrollmentToken: data.enrollmentToken,
            role: data.role,
            fullName: data.fullName,
            email: data.email,
            userId: data.userId,
          },
        })

        return
      }

      if (!data.accessToken || !data.role) {
        setError(
          'Sign-in could not be completed. Please try again.'
        )
        return
      }

      login(data)

      navigate(dashboardPathForRole(data.role), {
        replace: true,
      })
    } catch (err) {
      setError(
        err.response?.data?.error ??
        'Login failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card card p-4 p-md-5">
        <div className="text-center mb-4">
          <div className="auth-brand-mark" aria-hidden="true">
            <i className="bi bi-hospital" />
          </div>

          <p className="auth-eyebrow">MediQueue Clinic</p>

          <h1 className="h3 fw-bold mt-1">
            Welcome back
          </h1>

          <p className="text-muted mb-0">
            Sign in to manage your care and appointments.
          </p>
        </div>

        <Alert
          message={error}
          onClose={() => setError('')}
        />

        <Alert
          type="success"
          message={message}
          onClose={() => setMessage('')}
        />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label
              className="form-label fw-semibold"
              htmlFor="login-email"
            >
              Email address
            </label>

            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              className="form-control"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
              autoFocus
            />
          </div>

          <div className="mb-4">
            <label
              className="form-label fw-semibold"
              htmlFor="login-password"
            >
              Password
            </label>

            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              className="form-control"
              placeholder="Enter your password"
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
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="text-end small mt-3 mb-0">
          <Link to="/forgot-password">
            Forgot password?
          </Link>
        </p>

        <p className="text-center text-muted small mt-4 mb-0">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="text-primary fw-semibold"
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}
