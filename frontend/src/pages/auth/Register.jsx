import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../../services/authService'
import Alert from '../../components/shared/Alert'

export default function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirmPassword: '', role: 'Patient',
    bio: '',
  })
  const [profilePicture, setProfilePicture] = useState(null)
  const [certificateFile, setCertificateFile] = useState(null)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const fd = new FormData()
    fd.append('fullName',        form.fullName)
    fd.append('email',           form.email)
    fd.append('password',        form.password)
    fd.append('confirmPassword', form.confirmPassword)
    fd.append('role',            form.role)

    if (form.role === 'Doctor') {
      fd.append('bio', form.bio)
      if (profilePicture)  fd.append('profilePicture',  profilePicture)
      if (certificateFile) fd.append('certificateFile', certificateFile)
    }

    setLoading(true)
    try {
      const { data } = await authService.register(fd)
      setSuccess(data.message)
      setTimeout(() => navigate('/login'), 2500)
    } catch (err) {
      setError(err.response?.data?.error ?? 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-wrapper py-5">
      <section className="auth-card card p-4 p-md-5 auth-card-wide" aria-labelledby="register-title">
        <div className="text-center mb-4">
          <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-hospital" /></div>
          <p className="auth-eyebrow">MediQueue Clinic</p>
          <h1 className="h3 fw-bold mt-1" id="register-title">Create your account</h1>
          <p className="text-muted">Join the clinic community.</p>
        </div>

        <Alert type="danger"  message={error}   onClose={() => setError('')} />
        <Alert type="success" message={success} />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold" htmlFor="register-name">Full name</label>
            <input id="register-name" name="fullName" className="form-control" maxLength={300} value={form.fullName}
              onChange={handleChange} required />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold" htmlFor="register-email">Email</label>
            <input id="register-email" type="email" name="email" maxLength={512} className="form-control" value={form.email}
              onChange={handleChange} required />
          </div>

          <div className="row g-3 mb-3">
            <div className="col">
              <label className="form-label fw-semibold" htmlFor="register-password">Password</label>
              <input id="register-password" autoComplete="new-password" type="password" name="password" className="form-control" value={form.password}
                onChange={handleChange} required minLength={12} maxLength={72} />
            </div>
            <div className="col">
              <label className="form-label fw-semibold" htmlFor="register-confirm-password">Confirm password</label>
              <input id="register-confirm-password" autoComplete="new-password" type="password" name="confirmPassword" className="form-control"
                value={form.confirmPassword} onChange={handleChange} required />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold" htmlFor="register-role">I am registering as</label>
            <select id="register-role" name="role" className="form-select" value={form.role} onChange={handleChange}>
              <option value="Patient">Patient</option>
              <option value="Doctor">Doctor</option>
            </select>
          </div>

          {/* Doctor-only fields */}
          {form.role === 'Doctor' && (
            <>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="doctor-picture">Profile picture <span className="text-danger">*</span></label>
                <input id="doctor-picture" type="file" className="form-control" accept=".jpg,.jpeg,.png"
                  onChange={e => setProfilePicture(e.target.files[0])} required />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="doctor-certificate">Medical certificate <span className="text-danger">*</span></label>
                <input id="doctor-certificate" type="file" className="form-control" accept=".jpg,.jpeg,.png,.pdf"
                  onChange={e => setCertificateFile(e.target.files[0])} required />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold" htmlFor="doctor-bio">Short bio <span className="text-danger">*</span></label>
                <textarea id="doctor-bio" name="bio" className="form-control" rows={4} value={form.bio}
                  onChange={handleChange} placeholder="Tell us about your medical background…" required />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary w-100 mt-2" disabled={loading}>
            {loading
              ? <><span className="spinner-border spinner-border-sm me-2" />Registering…</>
              : 'Create Account'
            }
          </button>
        </form>

        <p className="text-center text-muted small mt-4 mb-0">
          Already have an account?{' '}
          <Link to="/login" className="text-primary fw-semibold">Sign in</Link>
        </p>
      </section>
    </main>
  )
}
