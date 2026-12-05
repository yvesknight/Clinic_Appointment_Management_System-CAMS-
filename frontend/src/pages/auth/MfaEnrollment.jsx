
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

export default function MfaEnrollment() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()

  const enrollmentToken = location.state?.enrollmentToken
  const role = location.state?.role
  const fullName = location.state?.fullName
  const email = location.state?.email
  const userId = location.state?.userId

  const [setup, setSetup] = useState(null)
  const [code, setCode] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState(null)
  const [pendingAccessToken, setPendingAccessToken] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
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
      const { data } = await authService.confirmMfaSetup(
        code,
        enrollmentToken
      )

      if (!data.accessToken) {
        setError('MFA was not confirmed successfully. Please try again.')
        return
      }

      setPendingAccessToken(data.accessToken)
      setRecoveryCodes(data.recoveryCodes ?? [])
      setEnrollmentComplete(true)
      setSetup(null)
      setCode('')
      setMessage(
        'Authenticator verification succeeded. Save your recovery codes securely.'
      )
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
    <main className="auth-wrapper">
      <section
        className="auth-card card p-4 p-md-5"
        aria-labelledby="enrollment-title"
      >
        <div className="auth-brand-mark" aria-hidden="true">
          <i className="bi bi-shield-lock" />
        </div>

        <p className="auth-eyebrow">MediQueue Clinic security</p>

        <h1 className="h3 fw-bold" id="enrollment-title">
          Set up authenticator verification
        </h1>

        <p className="text-muted">
          Before accessing your clinic workspace, secure your account
          with an authenticator app such as Google Authenticator or
          Microsoft Authenticator.
        </p>

        <Alert message={error} onClose={() => setError('')} />
        <Alert type="success" message={message} />

        {!setup && !enrollmentComplete && (
          <div className="mt-3">
            <button
              className="btn btn-primary w-100"
              disabled={loading}
              onClick={beginEnrollment}
              type="button"
            >
              {loading ? 'Preparing setup...' : 'Start authenticator setup'}
            </button>
          </div>
        )}

        {setup && !enrollmentComplete && (
          <div className="mfa-enrollment mt-4">
            <h2 className="h6 fw-bold">
              1. Scan or enter your setup key
            </h2>

            <p className="text-muted">
              Open your authenticator app and scan this QR code.
              Alternatively, enter the manual setup key.
            </p>

            <div className="text-center">
              <img
                className="mfa-qr"
                src={setup.qrCodeDataUri}
                alt="Authenticator setup QR code"
              />
            </div>

            <label
              className="form-label fw-semibold mt-3"
              htmlFor="manual-key"
            >
              Manual setup key
            </label>

            <code className="manual-key d-block" id="manual-key">
              {setup.manualSetupKey}
            </code>

            <form className="mt-4" onSubmit={confirmEnrollment}>
              <h2 className="h6 fw-bold">
                2. Verify your authenticator
              </h2>

              <label className="form-label" htmlFor="enrollment-code">
                Six-digit verification code
              </label>

              <input
                autoComplete="one-time-code"
                autoFocus
                className="form-control form-control-lg auth-code-input"
                id="enrollment-code"
                inputMode="numeric"
                maxLength={6}
                onChange={event => setCode(event.target.value)}
                pattern="[0-9]{6}"
                required
                value={code}
              />

              <button
                className="btn btn-primary w-100 mt-3"
                disabled={loading || code.length !== 6}
                type="submit"
              >
                {loading ? 'Verifying...' : 'Verify and enable MFA'}
              </button>
            </form>
          </div>
        )}

        {enrollmentComplete && (
          <div className="recovery-codes mt-4" aria-live="polite">
            <div className="alert alert-success">
              <i className="bi bi-check-circle-fill me-2" />
              Multi-factor authentication is now enabled.
            </div>

            <h2 className="h5 fw-bold">Save your recovery codes</h2>

            <p className="text-muted">
              Each recovery code can be used once if you cannot access
              your authenticator. These codes will not be shown again.
              Store them somewhere secure.
            </p>

            {recoveryCodes.length > 0 ? (
              <>
                <ol className="recovery-code-list">
                  {recoveryCodes.map(codeValue => (
                    <li key={codeValue}>
                      <code>{codeValue}</code>
                    </li>
                  ))}
                </ol>

                <button
                  className="btn btn-outline-primary w-100 mb-3"
                  onClick={copyRecoveryCodes}
                  type="button"
                >
                  <i className="bi bi-copy me-2" aria-hidden="true" />
                  Copy recovery codes
                </button>
              </>
            ) : (
              <p className="text-muted">
                No recovery codes were returned. You can continue to
                your workspace.
              </p>
            )}

            <button
              className="btn btn-primary w-100"
              onClick={continueToDashboard}
              type="button"
            >
              I have saved my codes - continue
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
