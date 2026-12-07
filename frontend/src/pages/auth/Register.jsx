import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../../services/authService'
import Alert from '../../components/shared/Alert'

const registerStyles = `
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
    max-width: 520px;
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 18px;
    padding: 2.25rem;
    box-shadow: 0 4px 24px rgba(15, 23, 42, 0.03);
    transition: max-width 0.2s ease;
  }
  .minimal-auth-card.doctor-mode {
    max-width: 580px;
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
    padding: 0.6rem 0.85rem;
    font-size: 0.9rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .role-card {
    border: 1px solid #e2e8f0;
    background-color: #ffffff;
    border-radius: 12px;
    padding: 0.85rem 1rem;
    cursor: pointer;
    text-align: left;
    transition: all 0.15s ease;
    width: 100%;
  }
  .role-card:hover {
    background-color: #f8fafc;
    border-color: #cbd5e1;
  }
  .role-card.active {
    background-color: #eff6ff;
    border-color: #2563eb;
    box-shadow: 0 0 0 1px #2563eb;
  }
  .role-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background-color: #f1f5f9;
    color: #475569;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1rem;
    flex-shrink: 0;
    transition: all 0.15s ease;
  }
  .role-card.active .role-icon {
    background-color: #2563eb;
    color: #ffffff;
  }
  .doctor-section-box {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 1.15rem;
  }
  .file-drop-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    background-color: #ffffff;
    border: 1px dashed #cbd5e1;
    border-radius: 10px;
    padding: 0.65rem 0.85rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .file-drop-label:hover {
    border-color: #2563eb;
    background-color: #eff6ff;
  }
  .file-drop-label.has-file {
    border-style: solid;
    border-color: #bbf7d0;
    background-color: #f0fdf4;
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
`

export default function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Patient',
    bio: '',
  })
  const [profilePicture, setProfilePicture]   = useState(null)
  const [certificateFile, setCertificateFile] = useState(null)
  const [error, setError]                     = useState('')
  const [success, setSuccess]                 = useState('')
  const [loading, setLoading]                 = useState(false)

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function selectRole(role) {
    setForm((prev) => ({ ...prev, role }))
    setError('')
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
    fd.append('fullName', form.fullName)
    fd.append('email', form.email)
    fd.append('password', form.password)
    fd.append('confirmPassword', form.confirmPassword)
    fd.append('role', form.role)

    if (form.role === 'Doctor') {
      fd.append('bio', form.bio)
      if (profilePicture) fd.append('profilePicture', profilePicture)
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

  const isDoctor = form.role === 'Doctor'
  const passwordsMismatch =
    form.confirmPassword.length > 0 && form.password !== form.confirmPassword

  return (
    <main className="minimal-auth-page">
      <style>{registerStyles}</style>

      <section
        className={`minimal-auth-card ${isDoctor ? 'doctor-mode' : ''}`}
        aria-labelledby="register-title"
      >
        {/* Brand & Heading */}
        <div className="text-center mb-4">
          <div className="brand-badge mb-3" aria-hidden="true">
            <i className="bi bi-hospital" />
          </div>
          <div className="micro-label mb-1">MediQueue Clinic</div>
          <h1
            className="h4 fw-bold text-dark mb-1"
            id="register-title"
            style={{ letterSpacing: '-0.02em' }}
          >
            Create your account
          </h1>
          <p className="text-muted small mb-0">
            Select your account type and enter your details to get started.
          </p>
        </div>

        <Alert type="danger" message={error} onClose={() => setError('')} />
        <Alert type="success" message={success} />

        <form onSubmit={handleSubmit}>
          {/* Interactive Role Selector Cards */}
          <div className="mb-3">
            <label className="form-label minimal-label d-block">I am registering as</label>
            <div className="row g-2">
              <div className="col-6">
                <button
                  type="button"
                  className={`role-card d-flex align-items-center gap-3 ${
                    form.role === 'Patient' ? 'active' : ''
                  }`}
                  onClick={() => selectRole('Patient')}
                >
                  <div className="role-icon">
                    <i className="bi bi-person" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="fw-semibold text-dark small">Patient</div>
                    <div className="text-muted text-truncate" style={{ fontSize: '0.73rem' }}>
                      Book & manage visits
                    </div>
                  </div>
                </button>
              </div>

              <div className="col-6">
                <button
                  type="button"
                  className={`role-card d-flex align-items-center gap-3 ${
                    form.role === 'Doctor' ? 'active' : ''
                  }`}
                  onClick={() => selectRole('Doctor')}
                >
                  <div className="role-icon">
                    <i className="bi bi-person-badge" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="fw-semibold text-dark small">Doctor</div>
                    <div className="text-muted text-truncate" style={{ fontSize: '0.73rem' }}>
                      Manage consultations
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Full Name */}
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="register-name">
              Full name
            </label>
            <input
              id="register-name"
              name="fullName"
              className="form-control minimal-input"
              placeholder={isDoctor ? 'e.g. Jane Doe' : 'Enter your full name'}
              maxLength={300}
              value={form.fullName}
              onChange={handleChange}
              required
            />
          </div>

          {/* Email */}
          <div className="mb-3">
            <label className="form-label minimal-label" htmlFor="register-email">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              maxLength={512}
              className="form-control minimal-input"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          {/* Passwords */}
          <div className="row g-3 mb-3">
            <div className="col-sm-6">
              <label className="form-label minimal-label" htmlFor="register-password">
                Password
              </label>
              <input
                id="register-password"
                autoComplete="new-password"
                type="password"
                name="password"
                className="form-control minimal-input"
                placeholder="Min. 12 characters"
                value={form.password}
                onChange={handleChange}
                required
                minLength={12}
                maxLength={72}
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label minimal-label" htmlFor="register-confirm-password">
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                autoComplete="new-password"
                type="password"
                name="confirmPassword"
                className="form-control minimal-input"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {passwordsMismatch && (
            <div className="text-danger small mb-3">
              <i className="bi bi-exclamation-circle me-1" />
              Passwords do not match.
            </div>
          )}

          {/* Doctor-Only Verification Section */}
          {isDoctor && (
            <div className="doctor-section-box mb-3">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="micro-label">Practitioner Verification</span>
                <span className="text-muted" style={{ fontSize: '0.74rem' }}>
                  Required for approval
                </span>
              </div>

              <div className="row g-2 mb-3">
                {/* Profile Picture Picker */}
                <div className="col-sm-6">
                  <label className="form-label minimal-label" htmlFor="doctor-picture">
                    Profile photo <span className="text-danger">*</span>
                  </label>
                  <label
                    htmlFor="doctor-picture"
                    className={`file-drop-label ${profilePicture ? 'has-file' : ''}`}
                  >
                    <div className="d-flex align-items-center gap-2 overflow-hidden">
                      <i
                        className={`bi ${
                          profilePicture
                            ? 'bi-check-circle-fill text-success'
                            : 'bi-image text-muted'
                        }`}
                      />
                      <span className="small text-truncate text-dark">
                        {profilePicture ? profilePicture.name : 'JPG or PNG'}
                      </span>
                    </div>
                    <span className="text-primary fw-medium" style={{ fontSize: '0.75rem' }}>
                      Browse
                    </span>
                  </label>
                  <input
                    id="doctor-picture"
                    type="file"
                    className="d-none"
                    accept=".jpg,.jpeg,.png"
                    onChange={(e) => setProfilePicture(e.target.files[0])}
                    required
                  />
                </div>

                {/* Medical Certificate Picker */}
                <div className="col-sm-6">
                  <label className="form-label minimal-label" htmlFor="doctor-certificate">
                    Medical license <span className="text-danger">*</span>
                  </label>
                  <label
                    htmlFor="doctor-certificate"
                    className={`file-drop-label ${certificateFile ? 'has-file' : ''}`}
                  >
                    <div className="d-flex align-items-center gap-2 overflow-hidden">
                      <i
                        className={`bi ${
                          certificateFile
                            ? 'bi-check-circle-fill text-success'
                            : 'bi-file-earmark-medical text-muted'
                        }`}
                      />
                      <span className="small text-truncate text-dark">
                        {certificateFile ? certificateFile.name : 'PDF, JPG, PNG'}
                      </span>
                    </div>
                    <span className="text-primary fw-medium" style={{ fontSize: '0.75rem' }}>
                      Browse
                    </span>
                  </label>
                  <input
                    id="doctor-certificate"
                    type="file"
                    className="d-none"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => setCertificateFile(e.target.files[0])}
                    required
                  />
                </div>
              </div>

              {/* Short Bio */}
              <div>
                <label className="form-label minimal-label" htmlFor="doctor-bio">
                  Professional bio <span className="text-danger">*</span>
                </label>
                <textarea
                  id="doctor-bio"
                  name="bio"
                  className="form-control minimal-input"
                  rows={3}
                  value={form.bio}
                  onChange={handleChange}
                  placeholder="Briefly describe your specialty, credentials, and clinical experience…"
                  required
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn-submit-minimal w-100 mt-2"
            disabled={loading || passwordsMismatch}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Creating account…
              </>
            ) : isDoctor ? (
              'Submit Practitioner Application'
            ) : (
              'Create Patient Account'
            )}
          </button>
        </form>

        <p
          className="text-center text-muted small pt-3 mt-4 mb-0"
          style={{ borderTop: '1px solid #f1f5f9' }}
        >
          Already have an account?{' '}
          <Link to="/login" className="text-primary fw-semibold text-decoration-none">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}