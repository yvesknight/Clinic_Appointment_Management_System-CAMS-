import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

const enrollmentStyles = `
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
    max-width: 480px;
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 18px;
    padding: 2.25rem;
    box-shadow: 0 4px 24px rgba(15, 23, 42, 0.03);
    transition: max-width 0.2s ease;
  }
  .minimal-auth-card.expanded {
    max-width: 540px;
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
  .brand-badge.complete {
    background-color: #f0fdf4;
    color: #16a34a;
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
  .step-box {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 1.15rem;
  }
  .qr-frame {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 0.65rem;
    display: inline-block;
    flex-shrink: 0;
  }
  .manual-key-box {
    background-color: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 0.5rem 0.75rem;
    font-size: 0.82rem;
    color: #0f172a;
    letter-spacing: 0.06em;
    word-break: break-all;
  }
  .recovery-vault {
    background-color: #fffbeb;
    border: 1px solid #fde68a;
    border-radius: 12px;
    padding: 1.15rem;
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
    padding: 0.45rem 0.65rem;
    font-size: 0.84rem;
    font-weight: 600;
    color: #0f172a;
    text-align: center;
    font-variant-numeric: tabular-nums;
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
  .btn-soft-outline {
    background-color: #ffffff;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 0.6rem 1rem;
    transition: all 0.15s ease;
  }
  .btn-soft-outline:hover {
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
    <main className="minimal-auth-page">
      <style>{enrollmentStyles}</style>

      <section
        className={`minimal-auth-card ${setup || enrollmentComplete ? 'expanded' : ''}`}
        aria-labelledby="enrollment-title"
      >
        {/* Header */}
        <div className="text-center mb-4">
          <div
            className={`brand-badge mb-3 ${enrollmentComplete ? 'complete' : ''}`}
            aria-hidden="true"
          >
            <i
              className={`bi ${
                enrollmentComplete ? 'bi-shield-check' : 'bi-shield-lock'
              }`}
            />
          </div>
          <div className="micro-label mb-1">MediQueue Clinic Security</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="enrollment-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            {enrollmentComplete
              ? 'Save your recovery codes'
              : 'Set up two-factor verification'}
          </h1>
          <p className="text-muted small mb-0">
            {enrollmentComplete
              ? 'Multi-factor authentication is now active on your account.'
              : 'Secure your clinic workspace with Google Authenticator, Microsoft Authenticator, or any TOTP app.'}
          </p>
        </div>

        <Alert message={error} onClose={() => setError('')} />
        <Alert type="success" message={message} onClose={() => setMessage('')} />

        {/* Step 0: Initial Prompt */}
        {!setup && !enrollmentComplete && (
          <div className="mt-3">
            <div className="step-box mb-3 small text-muted">
              <div className="fw-semibold text-dark mb-1">Why is this required?</div>
              Your role requires two-factor authentication before accessing patient or clinic
              records. Setup takes under a minute.
            </div>

            <button
              className="btn-submit-minimal w-100"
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
                'Start authenticator setup'
              )}
            </button>
          </div>
        )}

        {/* Step 1 & 2: QR Code + OTP Verification */}
        {setup && !enrollmentComplete && (
          <div className="mt-2">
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
                    style={{ width: 136, height: 136, display: 'block' }}
                  />
                </div>
                <div className="flex-grow-1" style={{ minWidth: 180 }}>
                  <label className="form-label minimal-label" htmlFor="manual-key">
                    Manual setup key
                  </label>
                  <code className="manual-key-box d-block" id="manual-key">
                    {setup.manualSetupKey}
                  </code>
                </div>
              </div>
            </div>

            <form onSubmit={confirmEnrollment}>
              <div className="micro-label mb-2">Step 2 · Verify Code</div>
              <label className="form-label minimal-label" htmlFor="enrollment-code">
                Six-digit verification code
              </label>
              <input
                autoComplete="one-time-code"
                autoFocus
                className="form-control minimal-input otp-verify-input mb-3"
                id="enrollment-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                onChange={(event) => setCode(event.target.value)}
                pattern="[0-9]{6}"
                required
                value={code}
              />

              <button
                className="btn-submit-minimal w-100"
                disabled={loading || code.length !== 6}
                type="submit"
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Verifying…
                  </>
                ) : (
                  'Verify and enable MFA'
                )}
              </button>
            </form>
          </div>
        )}

        {/* Step 3: One-Time Recovery Codes Vault */}
        {enrollmentComplete && (
          <div className="mt-2" aria-live="polite">
            {recoveryCodes.length > 0 ? (
              <div className="recovery-vault mb-3">
                <div className="d-flex align-items-center gap-2 mb-1">
                  <i className="bi bi-exclamation-triangle-fill text-warning" />
                  <span className="fw-bold text-dark small">One-time backup codes</span>
                </div>
                <p className="text-muted small mb-3">
                  Each code can be used once if your authenticator is unavailable. These codes
                  will not be shown again.
                </p>

                <ol className="recovery-grid mb-3">
                  {recoveryCodes.map((codeValue) => (
                    <li key={codeValue} className="recovery-code-chip">
                      <code>{codeValue}</code>
                    </li>
                  ))}
                </ol>

                <button
                  className="btn-soft-outline w-100"
                  onClick={copyRecoveryCodes}
                  type="button"
                >
                  <i className="bi bi-copy me-2" aria-hidden="true" />
                  Copy recovery codes
                </button>
              </div>
            ) : (
              <p className="text-muted small text-center mb-3">
                No recovery codes were returned. You can continue to your workspace.
              </p>
            )}

            <button
              className="btn-submit-minimal w-100"
              onClick={continueToDashboard}
              type="button"
            >
              I have saved my codes — continue to workspace
            </button>
          </div>
        )}

        {/* Footer */}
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