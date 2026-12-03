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
    <div className="auth-wrapper py-5">
      <div className="auth-card card p-4 p-md-5" style={{ maxWidth: 520 }}>
        <div className="text-center mb-4">
          <i className="bi bi-hospital fs-1 text-primary" />
          <h4 className="fw-bold mt-2">Create an Account</h4>
        </div>

        <Alert type="danger"  message={error}   onClose={() => setError('')} />
        <Alert type="success" message={success} />

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label fw-semibold">Full Name</label>
            <input name="fullName" className="form-control" value={form.fullName}
              onChange={handleChange} required />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Email</label>
            <input type="email" name="email" className="form-control" value={form.email}
              onChange={handleChange} required />
          </div>

          <div className="row g-3 mb-3">
            <div className="col">
              <label className="form-label fw-semibold">Password</label>
              <input type="password" name="password" className="form-control" value={form.password}
                onChange={handleChange} required minLength={6} />
            </div>
            <div className="col">
              <label className="form-label fw-semibold">Confirm Password</label>
              <input type="password" name="confirmPassword" className="form-control"
                value={form.confirmPassword} onChange={handleChange} required />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">I am a</label>
            <select name="role" className="form-select" value={form.role} onChange={handleChange}>
              <option value="Patient">Patient</option>
              <option value="Doctor">Doctor</option>
            </select>
          </div>

          {/* Doctor-only fields */}
          {form.role === 'Doctor' && (
            <>
              <div className="mb-3">
                <label className="form-label fw-semibold">Profile Picture <span className="text-danger">*</span></label>
                <input type="file" className="form-control" accept=".jpg,.jpeg,.png"
                  onChange={e => setProfilePicture(e.target.files[0])} required />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Medical Certificate <span className="text-danger">*</span></label>
                <input type="file" className="form-control" accept=".jpg,.jpeg,.png,.pdf"
                  onChange={e => setCertificateFile(e.target.files[0])} required />
              </div>
              <div className="mb-3">
                <label className="form-label fw-semibold">Short Bio <span className="text-danger">*</span></label>
                <textarea name="bio" className="form-control" rows={4} value={form.bio}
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
      </div>
    </div>
  )
}
