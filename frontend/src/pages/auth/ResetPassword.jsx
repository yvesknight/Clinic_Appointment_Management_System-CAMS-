import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { authService } from '../../services/authService'

const splitResetStyles = `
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

  /* Clean Underline Inputs matching Login & Register */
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
    transition: border-color 0.15s ease, background-color 0.15s ease, padding 0.15s ease;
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
    transition: background-color 0.15s ease;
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

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''

  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!token) {
      setError('This reset link is invalid or incomplete. Request a new reset link.')
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await authService.resetPassword(token, form.newPassword, form.confirmPassword)
      navigate('/login', {
        replace: true,
        state: {
          message: 'Your password has been updated. Sign in with your new password.',
        },
      })
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ??
          'The reset link is invalid, expired, or already used.'
      )
    } finally {
      setLoading(false)
    }
  }

  const passwordsMismatch =
    form.confirmPassword.length > 0 && form.newPassword !== form.confirmPassword

  return (
    <main className="split-auth-shell">
      <style>{splitResetStyles}</style>

      {/* LEFT HERO PANEL */}
      <section className="split-hero-pane" aria-hidden="true">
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
            <i className="bi bi-key" />
          </div>

          <h1 className="hero-title mb-4">
            Account
            <br />
            Recovery
          </h1>

          <p className="hero-subtitle mb-0">
            Create a strong new password to protect your clinical records and
            restore access to your MediQueue workspace.
          </p>
        </div>

        <div className="position-relative z-1 small" style={{ color: 'rgba(255,255,255,0.68)' }}>
          © {new Date().getFullYear()} MediQueue Clinic. All rights reserved.
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="split-form-pane" aria-labelledby="reset-title">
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

          {/* Heading & Instructions */}
          <div className="mb-4">
            <h2
              className="h3 fw-bold text-dark mb-2"
              id="reset-title"
              style={{ letterSpacing: '-0.02em' }}
            >
              Choose a new password
            </h2>
            <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
              Use at least 12 characters. Passwords are case-sensitive.
            </p>
          </div>

          {/* Missing Token Notice */}
          {!token && (
            <div
              className="p-3 rounded-3 mb-3 small text-warning-emphasis d-flex align-items-center gap-2"
              style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}
            >
              <i className="bi bi-exclamation-triangle-fill text-warning" />
              <span>This reset link is missing or invalid. Please request a new one.</span>
            </div>
          )}

          <Alert message={error} onClose={() => setError('')} />

          <form onSubmit={handleSubmit}>
            {/* New Password */}
            <div className="underline-field-wrap mb-3">
              <label className="visually-hidden" htmlFor="new-password">
                New password
              </label>
              <input
                autoComplete="new-password"
                autoFocus
                className="underline-input pe-5"
                id="new-password"
                maxLength={72}
                minLength={12}
                name="newPassword"
                onChange={updateField}
                placeholder="New password (min. 12 characters)"
                required
                type={showNew ? 'text' : 'password'}
                value={form.newPassword}
              />
              <button
                type="button"
                className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y p-1 text-decoration-none"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>

            {/* Confirm New Password */}
            <div className="underline-field-wrap mb-4">
              <label className="visually-hidden" htmlFor="confirm-password">
                Confirm new password
              </label>
              <input
                autoComplete="new-password"
                className="underline-input pe-5"
                id="confirm-password"
                maxLength={72}
                minLength={12}
                name="confirmPassword"
                onChange={updateField}
                placeholder="Confirm new password"
                required
                type={showConfirm ? 'text' : 'password'}
                value={form.confirmPassword}
              />
              <button
                type="button"
                className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y p-1 text-decoration-none"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>

            {passwordsMismatch && (
              <div className="text-danger small mb-3">
                <i className="bi bi-exclamation-circle me-1" />
                Passwords do not match.
              </div>
            )}

            <button
              className="btn-split-primary w-100 mt-2"
              disabled={loading || !token || passwordsMismatch}
              type="submit"
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Updating password…
                </>
              ) : (
                'Update Password'
              )}
            </button>
          </form>

          {/* Footer Links */}
          <div className="d-flex align-items-center justify-content-between small mt-4">
            <Link to="/login" className="text-muted text-decoration-none fw-medium">
              <i className="bi bi-arrow-left me-1" />
              Sign in
            </Link>
            <Link
              to="/forgot-password"
              className="text-dark fw-semibold text-decoration-underline"
            >
              Request new link
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}