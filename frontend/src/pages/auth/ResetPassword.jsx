import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Alert from '../../components/shared/Alert'
import { authService } from '../../services/authService'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') ?? ''
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    setForm(previous => ({ ...previous, [event.target.name]: event.target.value }))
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
      navigate('/login', { replace: true, state: { message: 'Your password has been updated. Sign in with your new password.' } })
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'The reset link is invalid, expired, or already used.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-wrapper">
      <section className="auth-card card p-4 p-md-5" aria-labelledby="reset-title">
        <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-key" /></div>
        <p className="auth-eyebrow">Account recovery</p>
        <h1 className="h3 fw-bold" id="reset-title">Choose a new password</h1>
        <p className="text-muted">Use at least 12 characters. Passwords are case-sensitive.</p>
        <Alert message={error} onClose={() => setError('')} />
        <form onSubmit={handleSubmit}>
          <label className="form-label fw-semibold" htmlFor="new-password">New password</label>
          <input autoComplete="new-password" className="form-control mb-3" id="new-password" maxLength={72} minLength={12} name="newPassword" onChange={updateField} required type="password" value={form.newPassword} />
          <label className="form-label fw-semibold" htmlFor="confirm-password">Confirm new password</label>
          <input autoComplete="new-password" className="form-control" id="confirm-password" maxLength={72} minLength={12} name="confirmPassword" onChange={updateField} required type="password" value={form.confirmPassword} />
          <button className="btn btn-primary w-100 mt-4" disabled={loading || !token} type="submit">
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Updating password…</> : 'Update password'}
          </button>
        </form>
        <p className="text-center small mt-4 mb-0"><Link to="/forgot-password">Request another reset link</Link></p>
      </section>
    </main>
  )
}
