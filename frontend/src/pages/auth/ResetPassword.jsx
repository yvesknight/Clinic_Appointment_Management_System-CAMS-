import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { authService } from '../../services/authService'

const resetPasswordStyles = `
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
    max-width: 440px;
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
    background-color: #eff6ff;
    color: #2563eb;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
  }
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .minimal-label {
    font-size: 0.8rem;
    font-weight: 600;
    color: #334155;
    margin-bottom: 0.4rem;
  }
  .minimal-input {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 0.6rem 0.85rem;
    font-size: 0.9rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .btn-submit-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 500;
    padding: 0.7rem 1.25rem;
    transition: background-color 0.15s ease;
  }
  .btn-submit-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-submit-minimal:disabled {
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
    <main className="minimal-auth-page">
      <style>{resetPasswordStyles}</style>

      <section className="minimal-auth-card" aria-labelledby="reset-title">
        {/* Brand & Heading */}
        <div className="text-center mb-4">
          <div className="brand-badge mb-3" aria-hidden="true">
            <i className="bi bi-key" />
          </div>
          <div className="micro-label mb-1">Account Recovery</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="reset-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            Choose a new password
          </h1>
          <p className="text-muted small mb-0">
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
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="new-password">
              New password
            </label>
            <div className="position-relative">
              <input
                autoComplete="new-password"
                autoFocus
                className="form-control minimal-input pe-5"
                id="new-password"
                maxLength={72}
                minLength={12}
                name="newPassword"
                onChange={updateField}
                placeholder="Min. 12 characters"
                required
                type={showNew ? 'text' : 'password'}
                value={form.newPassword}
              />
              <button
                type="button"
                className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y me-2 p-1 text-decoration-none"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="confirm-password">
              Confirm new password
            </label>
            <div className="position-relative">
              <input
                autoComplete="new-password"
                className="form-control minimal-input pe-5"
                id="confirm-password"
                maxLength={72}
                minLength={12}
                name="confirmPassword"
                onChange={updateField}
                placeholder="Re-enter new password"
                required
                type={showConfirm ? 'text' : 'password'}
                value={form.confirmPassword}
              />
              <button
                type="button"
                className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y me-2 p-1 text-decoration-none"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
          </div>

          {passwordsMismatch && (
            <div className="text-danger small mb-3">
              <i className="bi bi-exclamation-circle me-1" />
              Passwords do not match.
            </div>
          )}

          <button
            className="btn-submit-minimal w-100 mt-2"
            disabled={loading || !token || passwordsMismatch}
            type="submit"
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Updating password…
              </>
            ) : (
              'Update password'
            )}
          </button>
        </form>

        {/* Footer Links */}
        <div
          className="d-flex align-items-center justify-content-between small pt-3 mt-4"
          style={{ borderTop: '1px solid #f1f5f9' }}
        >
          <Link to="/login" className="text-muted text-decoration-none fw-medium">
            <i className="bi bi-arrow-left me-1" />
            Sign in
          </Link>
          <Link
            to="/forgot-password"
            className="text-primary text-decoration-none fw-semibold"
          >
            Request new link
          </Link>
        </div>
      </section>
    </main>
  )
}