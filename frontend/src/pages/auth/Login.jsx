import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

const splitLoginStyles = `
  .split-auth-shell {
    min-height: 100vh;
    background-color: #ffffff;
    display: flex;
    flex-direction: column;
  }
  @media (min-width: 992px) {
    .split-auth-shell {
      flex-direction: row;
    }
  }

  /* Left Brand Hero Panel */
  .split-hero-pane {
    position: relative;
    overflow: hidden;
    background: linear-gradient(145deg, #2563eb 0%, #1d4ed8 48%, #1e3a8a 100%);
    color: #ffffff;
    padding: 3rem 2.25rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  @media (min-width: 992px) {
    .split-hero-pane {
      width: 50%;
      padding: 4.5rem 5rem;
    }
  }
  .hero-arc-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    opacity: 0.22;
  }
  .hero-mark {
    width: 52px;
    height: 52px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.24);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.55rem;
    color: #ffffff;
  }
  .hero-title {
    font-size: clamp(2.15rem, 3.6vw, 3.15rem);
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.03em;
  }
  .hero-subtitle {
    color: rgba(255, 255, 255, 0.84);
    font-size: 1rem;
    line-height: 1.65;
    max-width: 410px;
  }

  /* Right Form Panel */
  .split-form-pane {
    flex: 1;
    background-color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 3rem 1.5rem;
  }
  @media (min-width: 992px) {
    .split-form-pane {
      width: 50%;
      padding: 4rem 4.5rem;
    }
  }
  .split-form-inner {
    width: 100%;
    max-width: 390px;
  }
  .brand-wordmark {
    font-size: 1.2rem;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.02em;
  }

  /* Clean Underline Inputs matching reference */
  .underline-field-wrap {
    position: relative;
  }
  .underline-input {
    width: 100%;
    border: none;
    border-bottom: 1.5px solid #e2e8f0;
    border-radius: 0;
    padding: 0.7rem 0.15rem;
    font-size: 0.95rem;
    color: #0f172a;
    background-color: transparent;
    transition: border-color 0.15s ease, background-color 0.15s ease;
  }
  .underline-input::placeholder {
    color: #94a3b8;
  }
  .underline-input:focus {
    outline: none;
    border-bottom-color: #0f172a;
    background-color: #f8fafc;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  /* Primary Dark CTA */
  .btn-split-primary {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 9px;
    font-size: 0.9rem;
    font-weight: 600;
    padding: 0.78rem 1.25rem;
    transition: background-color 0.15s ease, transform 0.1s ease;
  }
  .btn-split-primary:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-split-primary:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({
    email: '',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError]               = useState('')
  const [message, setMessage]           = useState(location.state?.message ?? '')
  const [loading, setLoading]           = useState(false)

  function handleChange(e) {
    setForm((prev) => ({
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
      const { data } = await authService.login(form.email.trim(), form.password)

      if (data.requiresMfa) {
        if (!data.mfaChallengeToken) {
          setError('The verification challenge could not be started. Please try again.')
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
          setError('MFA enrollment could not be started. Please try again.')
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
        setError('Sign-in could not be completed. Please try again.')
        return
      }

      login(data)
      navigate(dashboardPathForRole(data.role), { replace: true })
    } catch (err) {
      setError(err.response?.data?.error ?? 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="split-auth-shell">
      <style>{splitLoginStyles}</style>

      {/* LEFT HERO PANEL */}
      <section className="split-hero-pane" aria-hidden="true">
        {/* Subtle geometric overlapping arcs */}
        <svg
          className="hero-arc-svg"
          viewBox="0 0 600 800"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M-60 680 C 140 520, 260 280, 420 -40 L 640 120 L 640 840 Z"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <path
            d="M20 760 C 200 580, 320 340, 490 20 L 660 180 L 660 860 Z"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <path
            d="M110 830 C 270 640, 390 410, 560 90 L 680 240 L 680 880 Z"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>

        <div className="position-relative z-1 my-auto py-4">
          <div className="hero-mark mb-4">
            <i className="bi bi-hospital" />
          </div>

          <h1 className="hero-title mb-4">
            Hello
            <br />
            MediQueue!
          </h1>

          <p className="hero-subtitle mb-0">
            Streamline patient queues, coordinate consultations, and manage your
            clinical schedule with clarity and speed.
          </p>
        </div>

        <div className="position-relative z-1 small" style={{ color: 'rgba(255,255,255,0.68)' }}>
          © {new Date().getFullYear()} MediQueue Clinic. All rights reserved.
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="split-form-pane" aria-labelledby="login-title">
        <div className="split-form-inner">
          {/* Top Brand Wordmark */}
          <div className="d-flex align-items-center gap-2 mb-5">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-2"
              style={{
                width: 28,
                height: 28,
                backgroundColor: '#eff6ff',
                color: '#2563eb',
                fontSize: '0.9rem',
              }}
            >
              <i className="bi bi-hospital" />
            </span>
            <span className="brand-wordmark">MediQueue</span>
          </div>

          {/* Welcome Heading + Inline Register Prompt */}
          <div className="mb-4">
            <h2
              className="h3 fw-bold text-dark mb-2"
              id="login-title"
              style={{ letterSpacing: '-0.02em' }}
            >
              Welcome Back!
            </h2>
            <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="text-dark fw-semibold text-decoration-underline"
              >
                Create a new account now
              </Link>
              , it&apos;s quick and takes less than a minute.
            </p>
          </div>

          <Alert message={error} onClose={() => setError('')} />
          <Alert type="success" message={message} onClose={() => setMessage('')} />

          <form onSubmit={handleSubmit}>
            {/* Email Input */}
            <div className="underline-field-wrap mb-3">
              <label className="visually-hidden" htmlFor="login-email">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                autoComplete="email"
                className="underline-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>

            {/* Password Input with Visibility Toggle */}
            <div className="underline-field-wrap mb-4">
              <label className="visually-hidden" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                className="underline-input pe-5"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y p-1 text-decoration-none"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>

            <button
              type="submit"
              className="btn-split-primary w-100 mt-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in…
                </>
              ) : (
                'Login Now'
              )}
            </button>
          </form>

          {/* Centered Forgot Password Footer */}
          <p className="text-center text-muted small mt-4 mb-0">
            Forgot password?{' '}
            <Link
              to="/forgot-password"
              className="text-dark fw-semibold text-decoration-underline"
            >
              Click here
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}