import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/authService'
import { dashboardPathForRole } from '../../services/authRoutes'
import Alert from '../../components/shared/Alert'

export default function MfaVerification() {
  const location = useLocation()
  const navigate = useNavigate()
  const { login } = useAuth()
  const challengeToken = location.state?.challengeToken
  const [useRecoveryCode, setUseRecoveryCode] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
      if (useRecoveryCode) payload.recoveryCode = value
      else payload.code = value
      const { data } = await authService.verifyMfa(payload)
      if (data.requiresMfa || !data.accessToken) {
        setError('The verification could not be completed. Start sign-in again.')
        return
      }
      login(data)
      navigate(dashboardPathForRole(data.role), { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'Verification failed. Check the code and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-wrapper">
      <section className="auth-card card p-4 p-md-5" aria-labelledby="mfa-title">
        <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-shield-lock" /></div>
        <p className="auth-eyebrow">Secure sign in</p>
        <h1 className="h3 fw-bold" id="mfa-title">Verify your identity</h1>
        <p className="text-muted">{useRecoveryCode ? 'Enter one of your unused recovery codes.' : 'Enter the six-digit code from your authenticator app.'}</p>
        <Alert message={error} onClose={() => setError('')} />
        <form onSubmit={handleSubmit}>
          <label className="form-label fw-semibold" htmlFor="mfa-value">{useRecoveryCode ? 'Recovery code' : 'Authenticator code'}</label>
          <input
            autoComplete="one-time-code"
            autoFocus
            className="form-control form-control-lg auth-code-input"
            id="mfa-value"
            inputMode={useRecoveryCode ? 'text' : 'numeric'}
            maxLength={useRecoveryCode ? 39 : 6}
            onChange={event => setValue(event.target.value)}
            pattern={useRecoveryCode ? undefined : '[0-9]{6}'}
            required
            value={value}
          />
          <button className="btn btn-primary w-100 mt-4" disabled={loading || !challengeToken} type="submit">
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Verifying…</> : 'Verify and sign in'}
          </button>
        </form>
        <button className="btn btn-link mt-3 w-100" onClick={() => { setUseRecoveryCode(!useRecoveryCode); setValue(''); setError('') }} type="button">
          {useRecoveryCode ? 'Use an authenticator code' : 'Use a recovery code instead'}
        </button>
        <p className="text-center small mb-0"><Link to="/login">Return to sign in</Link></p>
      </section>
    </main>
  )
}
