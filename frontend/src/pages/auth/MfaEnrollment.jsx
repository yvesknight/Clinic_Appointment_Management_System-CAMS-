import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

const splitEnrollmentStyles = `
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
      width: 48%;
      position: sticky;
      top: 0;
      height: 100vh;
      padding: 4.5rem 4.5rem;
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
    font-size: clamp(2.1rem, 3.4vw, 3rem);
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.03em;
  }
  .hero-subtitle {
    color: rgba(255, 255, 255, 0.84);
    font-size: 1rem;
    line-height: 1.65;
    max-width: 400px;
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
      width: 52%;
      padding: 3.5rem 4rem;
    }
  }
  .split-form-inner {
    width: 100%;
    max-width: 430px;
  }
  .brand-wordmark {
    font-size: 1.2rem;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.02em;
  }
  .micro-label {
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .step-box {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 1.1rem;
  }
  .qr-frame {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 0.6rem;
    display: inline-block;
    flex-shrink: 0;
  }
  .manual-key-box {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 0.45rem 0.7rem;
    font-size: 0.8rem;
    color: #0f172a;
    letter-spacing: 0.06em;
    word-break: break-all;
  }

  /* Clean Underline OTP Input matching Login, Register, Forgot & Reset */
  .underline-input {
    width: 100%;
    border: none;
    border-bottom: 1.5px solid #e2e8f0;
    border-radius: 0;
    padding: 0.72rem 0.15rem;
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

  /* Recovery Codes Vault */
  .recovery-vault {
    background-color: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: 12px;
    padding: 1.1rem;
  }
  .recovery-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .recovery-code-chip {
    background: #ffffff;
    border: 1px solid #fde68a;
    border-radius: 8px;
    padding: 0.42rem 0.65rem;
    font-size: 0.82rem;
    font-weight: 600;
    color: #0f172a;
    text-align: center;
    font-variant-numeric: tabular-nums;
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
  .btn-split-outline {
    background-color: #ffffff;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    font-size: 0.84rem;
    font-weight: 500;
    padding: 0.6rem 1rem;
    transition: all 0.15s ease;
  }
  .btn-split-outline:hover {
    background-color: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
  }
`

export default function MfaEnrollment() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()

  const enrollmentToken = location.state?.enrollmentToken
  const role            = location.state?.role
  const fullName        = location.state?.fullName
  const email           = location.state?.email
  const userId          = location.state?.userId

  const [setup, setSetup]                           = useState(null)
  const [code, setCode]                             = useState('')
  const [recoveryCodes, setRecoveryCodes]           = useState(null)
  const [pendingAccessToken, setPendingAccessToken] = useState('')
  const [error, setError]                           = useState('')
  const [message, setMessage]                       = useState('')
  const [loading, setLoading]                       = useState(false)
  const [enrollmentComplete, setEnrollmentComplete] = useState(false)

  useEffect(() => {
    if (!enrollmentToken) {
      navigate('/login', {
        replace: true,
        state: {
          message: 'Your MFA enrollment session is unavailable. Please sign in again.',
        },
      })
    }
  }, [enrollmentToken, navigate])

  async function beginEnrollment() {
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await authService.beginMfaSetup(enrollmentToken)
      setSetup(data)
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ??
          'Authenticator setup could not be started. Please sign in again if your enrollment session has expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function confirmEnrollment(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      const { data } = await authService.confirmMfaSetup(code.trim(), enrollmentToken)

      if (!data.accessToken) {
        setError('MFA was not confirmed successfully. Please try again.')
        return
      }

      setPendingAccessToken(data.accessToken)
      setRecoveryCodes(data.recoveryCodes ?? [])
      setEnrollmentComplete(true)
      setSetup(null)
      setCode('')
      setMessage('Authenticator verification succeeded. Save your recovery codes securely.')
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ??
          'The authenticator code is invalid or your enrollment session has expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function copyRecoveryCodes() {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'))
      setMessage('Recovery codes copied. Store them in a secure place.')
    } catch {
      setError('Copy was unavailable. Select and copy the codes manually.')
    }
  }

  function continueToDashboard() {
    if (!pendingAccessToken) {
      setError('Your authenticated session is unavailable. Please sign in again.')
      return
    }

    login({
      accessToken: pendingAccessToken,
      role,
      fullName,
      email,
      userId,
    })

    navigate(dashboardPathForRole(role), { replace: true })
  }

  if (!enrollmentToken) {
    return null
  }

  return (
    <main className="split-auth-shell">
      <style>{splitEnrollmentStyles}</style>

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
            <i className={`bi ${enrollmentComplete ? 'bi-shield-check' : 'bi-shield-lock'}`} />
          </div>

          <h1 className="hero-title mb-4">
            Protect Your
            <br />
            Workspace
          </h1>

          <p className="hero-subtitle mb-0">
            Pair an authenticator app to safeguard patient records, clinical
            schedules, and your MediQueue account.
          </p>
        </div>

        <div className="position-relative z-1 small" style={{ color: 'rgba(255,255,255,0.68)' }}>
          © {new Date().getFullYear()} MediQueue Clinic. All rights reserved.
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="split-form-pane" aria-labelledby="enrollment-title">
        <div className="split-form-inner">
          {/* Top Brand Wordmark */}
          <div className="d-flex align-items-center gap-2 mb-4">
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

          {/* Heading */}
          <div className="mb-4">
            <h2
              className="h3 fw-bold text-dark mb-2"
              id="enrollment-title"
              style={{ letterSpacing: '-0.02em' }}
            >
              {enrollmentComplete
                ? 'Save your recovery codes'
                : 'Set up two-factor verification'}
            </h2>
            <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
              {enrollmentComplete
                ? 'Multi-factor authentication is now enabled on your account.'
                : 'Use Google Authenticator, Microsoft Authenticator, or any compatible TOTP app.'}
            </p>
          </div>

          <Alert message={error} onClose={() => setError('')} />
          <Alert type="success" message={message} onClose={() => setMessage('')} />

          {/* Step 0: Initial Prompt */}
          {!setup && !enrollmentComplete && (
            <div>
              <div className="step-box mb-4 small text-muted">
                <div className="fw-semibold text-dark mb-1">Why is this required?</div>
                Your role requires two-factor authentication before accessing patient
                or clinic records. Setup takes under a minute.
              </div>

              <button
                className="btn-split-primary w-100"
                disabled={loading}
                onClick={beginEnrollment}
                type="button"
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Preparing setup…
                  </>
                ) : (
                  'Start Authenticator Setup'
                )}
              </button>
            </div>
          )}

          {/* Step 1 & 2: QR Code + OTP Verification */}
          {setup && !enrollmentComplete && (
            <div>
              <div className="step-box mb-3">
                <div className="micro-label mb-2">Step 1 · Scan or Copy Key</div>
                <p className="text-muted small mb-3">
                  Scan this QR code in your authenticator app, or enter the setup key manually.
                </p>

                <div className="d-flex align-items-center flex-wrap gap-3">
                  <div className="qr-frame">
                    <img
                      src={setup.qrCodeDataUri}
                      alt="Authenticator setup QR code"
                      style={{ width: 124, height: 124, display: 'block' }}
                    />
                  </div>
                  <div className="flex-grow-1" style={{ minWidth: 165 }}>
                    <div className="small fw-semibold text-dark mb-1">Manual setup key</div>
                    <code className="manual-key-box d-block" id="manual-key">
                      {setup.manualSetupKey}
                    </code>
                  </div>
                </div>
              </div>

              <form onSubmit={confirmEnrollment}>
                <div className="micro-label mb-1">Step 2 · Verify Code</div>
                <div className="mb-3">
                  <label className="visually-hidden" htmlFor="enrollment-code">
                    Six-digit verification code
                  </label>
                  <input
                    autoComplete="one-time-code"
                    autoFocus
                    className="underline-input otp-underline"
                    id="enrollment-code"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    onChange={(event) => setCode(event.target.value)}
                    pattern="[0-9]{6}"
                    required
                    value={code}
                  />
                </div>

                <button
                  className="btn-split-primary w-100 mt-2"
                  disabled={loading || code.length !== 6}
                  type="submit"
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Verifying…
                    </>
                  ) : (
                    'Verify and Enable MFA'
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Step 3: One-Time Recovery Codes Vault */}
          {enrollmentComplete && (
            <div aria-live="polite">
              {recoveryCodes.length > 0 ? (
                <div className="recovery-vault mb-3">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <i className="bi bi-exclamation-triangle-fill text-warning" />
                    <span className="fw-bold text-dark small">One-time backup codes</span>
                  </div>
                  <p className="text-muted small mb-3">
                    Each code can be used once if your authenticator is unavailable. These
                    codes will not be shown again.
                  </p>

                  <ol className="recovery-grid mb-3">
                    {recoveryCodes.map((codeValue) => (
                      <li key={codeValue} className="recovery-code-chip">
                        <code>{codeValue}</code>
                      </li>
                    ))}
                  </ol>

                  <button
                    className="btn-split-outline w-100"
                    onClick={copyRecoveryCodes}
                    type="button"
                  >
                    <i className="bi bi-copy me-2" aria-hidden="true" />
                    Copy recovery codes
                  </button>
                </div>
              ) : (
                <p className="text-muted small mb-3">
                  No recovery codes were returned. You can continue to your workspace.
                </p>
              )}

              <button
                className="btn-split-primary w-100"
                onClick={continueToDashboard}
                type="button"
              >
                I Have Saved My Codes — Continue
              </button>
            </div>
          )}

          {/* Footer Link */}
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