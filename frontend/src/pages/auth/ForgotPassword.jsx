import { useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { authService } from '../../services/authService'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const { data } = await authService.forgotPassword(email)
      setMessage(data.message ?? 'If the address is registered, reset instructions will be sent.')
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'Password reset is unavailable right now. Please try again later.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-wrapper">
      <section className="auth-card card p-4 p-md-5" aria-labelledby="forgot-title">
        <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-envelope-lock" /></div>
        <p className="auth-eyebrow">Account recovery</p>
        <h1 className="h3 fw-bold" id="forgot-title">Reset your password</h1>
        <p className="text-muted">Enter the email address associated with your MediQueue account. If it is registered, we’ll send a time-limited reset link.</p>
        <Alert message={error} onClose={() => setError('')} />
        <Alert type="success" message={message} />
        <form onSubmit={handleSubmit}>
          <label className="form-label fw-semibold" htmlFor="reset-email">Email address</label>
          <input autoComplete="email" className="form-control" id="reset-email" maxLength={512} onChange={event => setEmail(event.target.value)} required type="email" value={email} />
          <button className="btn btn-primary w-100 mt-4" disabled={loading} type="submit">
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Sending request…</> : 'Send reset instructions'}
          </button>
        </form>
        <p className="text-center small mt-4 mb-0"><Link to="/login">Return to sign in</Link></p>
      </section>
    </main>
  )
}
