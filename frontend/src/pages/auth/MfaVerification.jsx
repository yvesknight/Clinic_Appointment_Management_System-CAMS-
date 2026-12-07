import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

const splitMfaStyles = `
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

  /* Clean Underline Inputs matching Login, Register, Forgot & Reset */
  .underline-field-wrap {
    position: relative;
  }
  .underline-input {
    width: 100%;
    border: none;
    border-bottom: 1.5px solid #e2e8f0;
    border-radius: 0;
    padding: 0.75rem 0.15rem;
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
  }
  .otp-underline {
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.35em;
    font-weight: 700;
    font-size: 1.35rem;
    text-align: center;
  }
  .otp-underline::placeholder {
    letter-spacing: 0.35em;
    font-weight: 400;
  }
  .recovery-underline {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    letter-spacing: 0.08em;
    font-size: 1rem;
    text-align: center;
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

  /* Secondary Mode Toggle */
  .btn-split-outline {
    background-color: #ffffff;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 0.65rem 1rem;
    transition: all 0.15s ease;
  }
  .btn-split-outline:hover {
    background-color: #f8fafc;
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
    <main className="split-auth-shell">
      <style>{splitMfaStyles}</style>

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
            <i className={`bi ${useRecoveryCode ? 'bi-key' : 'bi-shield-lock'}`} />
          </div>

          <h1 className="hero-title mb-4">
            Two-Step
            <br />
            Verification <span role="img" aria-label="lock">🛡️</span>
          </h1>

          <p className="hero-subtitle mb-0">
            Confirm your identity to keep patient records, consultations, and
            clinic operations protected.
          </p>
        </div>

        <div className="position-relative z-1 small" style={{ color: 'rgba(255,255,255,0.68)' }}>
          © {new Date().getFullYear()} MediQueue Clinic. All rights reserved.
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="split-form-pane" aria-labelledby="mfa-title">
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

          {/* Heading & Mode Description */}
          <div className="mb-4">
            <h2
              className="h3 fw-bold text-dark mb-2"
              id="mfa-title"
              style={{ letterSpacing: '-0.02em' }}
            >
              Verify your identity
            </h2>
            <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
              {useRecoveryCode
                ? 'Enter one of your unused single-use backup recovery codes.'
                : 'Enter the 6-digit verification code from your authenticator app.'}
            </p>
          </div>

          {/* Expired Session Notice */}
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
            <div className="underline-field-wrap mb-4">
              <label className="visually-hidden" htmlFor="mfa-value">
                {useRecoveryCode ? 'Recovery code' : 'Authenticator code'}
              </label>
              <input
                autoComplete="one-time-code"
                autoFocus
                className={`underline-input ${
                  useRecoveryCode ? 'recovery-underline' : 'otp-underline'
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
              className="btn-split-primary w-100 mt-2"
              disabled={loading || !challengeToken}
              type="submit"
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Verifying…
                </>
              ) : (
                'Verify and Sign In'
              )}
            </button>
          </form>

          <button
            className="btn-split-outline w-100 mt-3"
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

          <p className="text-center text-muted small mt-4 mb-0">
            <Link
              to="/login"
              className="text-dark fw-semibold text-decoration-underline"
            >
              Return to sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}