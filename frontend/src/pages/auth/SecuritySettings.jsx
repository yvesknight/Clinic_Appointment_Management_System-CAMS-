import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'

export default function SecuritySettings() {
  const { session, updateAccessToken, clearSession } = useAuth()
  const navigate = useNavigate()
  const [enabled, setEnabled] = useState(null)
  const [setup, setSetup] = useState(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [recoveryCodes, setRecoveryCodes] = useState(null)
  const [recoverySaved, setRecoverySaved] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    authService.getMfaStatus()
      .then(({ data }) => { if (active) setEnabled(Boolean(data.enabled)) })
      .catch(requestError => { if (active) setError(requestError.response?.data?.error ?? 'Security settings could not be loaded.') })
    return () => { active = false }
  }, [])

  function beginRequest() {
    setError('')
    setMessage('')
    setLoading(true)
  }

  async function beginEnrollment() {
    beginRequest()
    try {
      const { data } = await authService.beginMfaSetup()
      setSetup(data)
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'Authenticator setup could not be started.')
    } finally {
      setLoading(false)
    }
  }

  async function confirmEnrollment(event) {
    event.preventDefault()
    beginRequest()
    try {
      const { data } = await authService.confirmMfaSetup(code)
      updateAccessToken(data.accessToken)
      setEnabled(true)
      setSetup(null)
      setCode('')
      setRecoveryCodes(data.recoveryCodes)
      setRecoverySaved(false)
      setMessage('Authenticator MFA is enabled. Save these recovery codes now; they will not be shown again.')
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'The code is invalid or setup has expired.')
    } finally {
      setLoading(false)
    }
  }

  async function regenerateCodes(event) {
    event.preventDefault()
    beginRequest()
    try {
      const { data } = await authService.regenerateRecoveryCodes(password, code)
      updateAccessToken(data.accessToken)
      setRecoveryCodes(data.recoveryCodes)
      setRecoverySaved(false)
      setPassword('')
      setCode('')
      setMessage('New recovery codes were created. Previous codes are no longer valid.')
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'The password or authenticator code is invalid.')
    } finally {
      setLoading(false)
    }
  }

  async function disableMfa(event) {
    event.preventDefault()
    beginRequest()
    try {
      await authService.disableMfa(password, code)
      clearSession()
      navigate('/login', { replace: true, state: { message: 'Authenticator MFA was disabled. Sign in again to continue.' } })
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'The password or authenticator code is invalid.')
      setLoading(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await authService.changePassword(currentPassword, newPassword, confirmPassword)
      clearSession()
      navigate('/login', { replace: true, state: { message: 'Your password was changed. Sign in again with your new password.' } })
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'The current password is invalid or the new password does not meet requirements.')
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

  return (
    <div className="security-page">
      <div className="security-heading">
        <p className="auth-eyebrow">Account protection</p>
        <h1 className="h2 fw-bold">Security settings</h1>
        <p className="text-muted">Manage your authenticator and password for {session?.email}.</p>
      </div>
      <Alert message={error} onClose={() => setError('')} />
      <Alert type="success" message={message} />

      <section className="security-panel card" aria-labelledby="mfa-heading">
        <div className="security-panel-heading">
          <div className="security-icon"><i className="bi bi-shield-lock" aria-hidden="true" /></div>
          <div>
            <h2 className="h5 mb-1" id="mfa-heading">Authenticator verification</h2>
            <p className="text-muted mb-0">Use a time-based code from Google Authenticator, Microsoft Authenticator, or another compatible app.</p>
          </div>
          <span className={`badge ${enabled ? 'text-bg-success' : 'text-bg-secondary'}`}>{enabled === null ? 'Checking…' : enabled ? 'Enabled' : 'Not enabled'}</span>
        </div>

        {enabled === false && !setup && (
          <button className="btn btn-primary mt-4" disabled={loading} onClick={beginEnrollment} type="button">
            {loading ? 'Preparing setup…' : 'Set up authenticator'}
          </button>
        )}

        {setup && (
          <div className="mfa-enrollment mt-4">
            <h3 className="h6 fw-bold">1. Scan or enter your setup key</h3>
            <p className="text-muted">Scan the QR code with your authenticator app, or enter the key manually.</p>
            <img className="mfa-qr" src={setup.qrCodeDataUri} alt="Authenticator setup QR code" />
            <label className="form-label fw-semibold mt-3" htmlFor="manual-key">Manual setup key</label>
            <code className="manual-key d-block" id="manual-key">{setup.manualSetupKey}</code>
            <form className="mt-4" onSubmit={confirmEnrollment}>
              <h3 className="h6 fw-bold">2. Verify the authenticator</h3>
              <label className="form-label" htmlFor="enrollment-code">Six-digit code</label>
              <input autoComplete="one-time-code" className="form-control auth-code-input" id="enrollment-code" inputMode="numeric" maxLength={6} onChange={event => setCode(event.target.value)} pattern="[0-9]{6}" required value={code} />
              <button className="btn btn-primary mt-3" disabled={loading} type="submit">{loading ? 'Verifying…' : 'Enable MFA'}</button>
            </form>
          </div>
        )}

        {enabled && (
          <form className="mfa-management mt-4" onSubmit={regenerateCodes}>
            <p className="text-muted">MFA is required at sign-in. Recovery codes can each be used once if your authenticator is unavailable.</p>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="mfa-password">Confirm your password</label>
                <input autoComplete="current-password" className="form-control" id="mfa-password" onChange={event => setPassword(event.target.value)} required type="password" value={password} />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="mfa-code">Authenticator code</label>
                <input autoComplete="one-time-code" className="form-control" id="mfa-code" inputMode="numeric" maxLength={6} onChange={event => setCode(event.target.value)} pattern="[0-9]{6}" required value={code} />
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <button className="btn btn-outline-primary" disabled={loading} type="submit">Generate new recovery codes</button>
              <button className="btn btn-outline-danger" disabled={loading} onClick={disableMfa} type="button">Disable MFA</button>
            </div>
          </form>
        )}

        {recoveryCodes && !recoverySaved && (
          <div className="recovery-codes mt-4" aria-live="polite">
            <h3 className="h6 fw-bold">Store your recovery codes securely</h3>
            <p className="text-muted">These codes are shown once. Anyone with a code can use it to complete a sign-in challenge.</p>
            <ol className="recovery-code-list">{recoveryCodes.map(codeValue => <li key={codeValue}><code>{codeValue}</code></li>)}</ol>
            <div className="d-flex gap-2 flex-wrap">
              <button className="btn btn-outline-primary" onClick={copyRecoveryCodes} type="button"><i className="bi bi-copy me-2" aria-hidden="true" />Copy codes</button>
              <button className="btn btn-primary" onClick={() => setRecoverySaved(true)} type="button">I have stored these codes</button>
            </div>
          </div>
        )}
      </section>

      <section className="security-panel card mt-4" aria-labelledby="password-heading">
        <div className="security-panel-heading">
          <div className="security-icon"><i className="bi bi-key" aria-hidden="true" /></div>
          <div>
            <h2 className="h5 mb-1" id="password-heading">Change password</h2>
            <p className="text-muted mb-0">Use at least 12 characters. Changing your password ends active sessions.</p>
          </div>
        </div>
        <form className="mt-4" onSubmit={changePassword}>
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="current-password">Current password</label>
              <input autoComplete="current-password" className="form-control" id="current-password" onChange={event => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="change-new-password">New password</label>
              <input autoComplete="new-password" className="form-control" id="change-new-password" maxLength={72} minLength={12} onChange={event => setNewPassword(event.target.value)} required type="password" value={newPassword} />
            </div>
            <div className="col-md-6">
              <label className="form-label" htmlFor="change-confirm-password">Confirm new password</label>
              <input autoComplete="new-password" className="form-control" id="change-confirm-password" maxLength={72} minLength={12} onChange={event => setConfirmPassword(event.target.value)} required type="password" value={confirmPassword} />
            </div>
          </div>
          <button className="btn btn-primary mt-3" disabled={loading} type="submit">{loading ? 'Updating…' : 'Update password'}</button>
        </form>
      </section>
      <p className="small mt-4"><Link to={dashboardPathForRole(session?.role)}>Return to your clinic workspace</Link></p>
    </div>
  )
}
