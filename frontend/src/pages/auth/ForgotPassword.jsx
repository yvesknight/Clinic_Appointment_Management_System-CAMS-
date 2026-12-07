import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { authService } from '../../services/authService'

const forgotPasswordStyles = `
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

export default function ForgotPassword() {
  const [email, setEmail]     = useState('')
  const [error, setError]     = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const { data } = await authService.forgotPassword(email.trim())
      setMessage(
        data.message ?? 'If the address is registered, reset instructions will be sent.'
      )
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ??
          'Password reset is unavailable right now. Please try again later.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="minimal-auth-page">
      <style>{forgotPasswordStyles}</style>

      <section className="minimal-auth-card" aria-labelledby="forgot-title">
        {/* Brand & Heading */}
        <div className="text-center mb-4">
          <div className="brand-badge mb-3" aria-hidden="true">
            <i className="bi bi-envelope-lock" />
          </div>
          <div className="micro-label mb-1">Account Recovery</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="forgot-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            Reset your password
          </h1>
          <p className="text-muted small mb-0">
            Enter your MediQueue email address and we’ll send a time-limited reset link if an
            account exists.
          </p>
        </div>

        <Alert message={error} onClose={() => setError('')} />
        <Alert type="success" message={message} onClose={() => setMessage('')} />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="reset-email">
              Email address
            </label>
            <input
              autoComplete="email"
              autoFocus
              className="form-control minimal-input"
              id="reset-email"
              maxLength={512}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />
          </div>

          <button
            className="btn-submit-minimal w-100 mt-2"
            disabled={loading}
            type="submit"
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Sending instructions…
              </>
            ) : (
              'Send reset instructions'
            )}
          </button>
        </form>

        <p
          className="text-center text-muted small pt-3 mt-4 mb-0"
          style={{ borderTop: '1px solid #f1f5f9' }}
        >
          <Link to="/login" className="text-primary fw-semibold text-decoration-none">
            <i className="bi bi-arrow-left me-1" />
            Return to sign in
          </Link>
        </p>
      </section>
    </main>
  )
}