import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

const mfaStyles = `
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
    padding: 0.65rem 0.9rem;
    font-size: 0.95rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .otp-verify-input {
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.3em;
    font-weight: 600;
    font-size: 1.2rem;
    text-align: center;
  }
  .recovery-verify-input {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    letter-spacing: 0.06em;
    font-size: 0.95rem;
    text-align: center;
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
  .btn-mode-toggle {
    background-color: #f8fafc;
    color: #475569;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    font-size: 0.83rem;
    font-weight: 500;
    padding: 0.55rem 1rem;
    transition: all 0.15s ease;
  }
  .btn-mode-toggle:hover {
    background-color: #f1f5f9;
    border-color: #cbd5e1;
    color: #0f172a;
  }
`

export default function MfaVerification() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()
  const challengeToken = location.state?.challengeToken

  const [useRecoveryCode, setUseRecoveryCode] = useState(false)
  const [value, setValue]                     = useState('')
  const [error, setError]                     = useState('')
  const [loading, setLoading]                 = useState(false)

  function toggleMode() {
    setUseRecoveryCode((prev) => !prev)
    setValue('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!challengeToken) {
      setError('This sign-in challenge is no longer available. Start sign-in again.')
      return
    }

    setError('')
    setLoading(true)
    try {
      const payload = { challengeToken }
      if (useRecoveryCode) payload.recoveryCode = value.trim()
      else payload.code = value.trim()

      const { data } = await authService.verifyMfa(payload)
      if (data.requiresMfa || !data.accessToken) {
        setError('The verification could not be completed. Start sign-in again.')
        return
      }
      login(data)
      navigate(dashboardPathForRole(data.role), { replace: true })
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ??
          'Verification failed. Check the code and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="minimal-auth-page">
      <style>{mfaStyles}</style>

      <section className="minimal-auth-card" aria-labelledby="mfa-title">
        {/* Header */}
        <div className="text-center mb-4">
          <div className="brand-badge mb-3" aria-hidden="true">
            <i className={`bi ${useRecoveryCode ? 'bi-key' : 'bi-shield-lock'}`} />
          </div>
          <div className="micro-label mb-1">Secure Sign In</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="mfa-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            Verify your identity
          </h1>
          <p className="text-muted small mb-0">
            {useRecoveryCode
              ? 'Enter one of your single-use backup recovery codes.'
              : 'Enter the 6-digit code from your authenticator app.'}
          </p>
        </div>

        {/* Missing Session Warning */}
        {!challengeToken && (
          <div
            className="p-3 rounded-3 mb-3 small text-warning-emphasis d-flex align-items-center gap-2"
            style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a' }}
          >
            <i className="bi bi-exclamation-triangle-fill text-warning" />
            <span>Your verification session expired. Please sign in again.</span>
          </div>
        )}

        <Alert message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="mfa-value">
              {useRecoveryCode ? 'Recovery code' : 'Authenticator code'}
            </label>
            <input
              autoComplete="one-time-code"
              autoFocus
              className={`form-control minimal-input ${
                useRecoveryCode ? 'recovery-verify-input' : 'otp-verify-input'
              }`}
              id="mfa-value"
              inputMode={useRecoveryCode ? 'text' : 'numeric'}
              maxLength={useRecoveryCode ? 39 : 6}
              placeholder={useRecoveryCode ? 'XXXX-XXXX' : '000000'}
              onChange={(event) => setValue(event.target.value)}
              pattern={useRecoveryCode ? undefined : '[0-9]{6}'}
              required
              value={value}
            />
          </div>

          <button
            className="btn-submit-minimal w-100 mt-2"
            disabled={loading || !challengeToken}
            type="submit"
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Verifying…
              </>
            ) : (
              'Verify and sign in'
            )}
          </button>
        </form>

        <button
          className="btn-mode-toggle w-100 mt-3"
          onClick={toggleMode}
          type="button"
        >
          <i
            className={`bi ${
              useRecoveryCode ? 'bi-phone' : 'bi-key'
            } me-2 text-muted`}
          />
          {useRecoveryCode
            ? 'Use authenticator app code instead'
            : 'Use a backup recovery code'}
        </button>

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