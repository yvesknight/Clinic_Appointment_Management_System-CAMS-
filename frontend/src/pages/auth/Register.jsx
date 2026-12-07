import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../../services/authService'
import Alert from '../../components/shared/Alert'

const splitRegisterStyles = `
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
      width: 46%;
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
      width: 54%;
      padding: 3.5rem 4rem;
    }
  }
  .split-form-inner {
    width: 100%;
    max-width: 460px;
  }
  .brand-wordmark {
    font-size: 1.2rem;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.02em;
  }

  /* Role Selector Pills */
  .role-toggle-card {
    border: 1px solid #e2e8f0;
    background-color: #ffffff;
    border-radius: 10px;
    padding: 0.65rem 0.85rem;
    cursor: pointer;
    text-align: left;
    transition: all 0.15s ease;
    width: 100%;
  }
  .role-toggle-card:hover {
    background-color: #f8fafc;
    border-color: #cbd5e1;
  }
  .role-toggle-card.active {
    background-color: #eff6ff;
    border-color: #2563eb;
    box-shadow: 0 0 0 1px #2563eb;
  }
  .role-toggle-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background-color: #f1f5f9;
    color: #475569;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.95rem;
    flex-shrink: 0;
    transition: all 0.15s ease;
  }
  .role-toggle-card.active .role-toggle-icon {
    background-color: #2563eb;
    color: #ffffff;
  }

  /* Clean Underline Inputs matching Login */
  .underline-field-wrap {
    position: relative;
  }
  .underline-input {
    width: 100%;
    border: none;
    border-bottom: 1.5px solid #e2e8f0;
    border-radius: 0;
    padding: 0.68rem 0.15rem;
    font-size: 0.94rem;
    color: #0f172a;
    background-color: transparent;
    transition: border-color 0.15s ease, background-color 0.15s ease, padding 0.15s ease;
  }
  .underline-input::placeholder {
    color: #94a3b8;
  }
  .underline-input:focus {
    outline: none;
    border-bottom-color: #0f172a;
    background-color: #f8fafc;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  /* Doctor Verification Box */
  .doctor-inset-box {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 1rem;
  }
  .micro-label {
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .file-drop-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    background-color: #ffffff;
    border: 1px dashed #cbd5e1;
    border-radius: 9px;
    padding: 0.58rem 0.75rem;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .file-drop-row:hover {
    border-color: #2563eb;
    background-color: #eff6ff;
  }
  .file-drop-row.has-file {
    border-style: solid;
    border-color: #bbf7d0;
    background-color: #f0fdf4;
  }
  .bio-textarea {
    width: 100%;
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    padding: 0.6rem 0.8rem;
    font-size: 0.88rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .bio-textarea:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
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
  const [showPassword, setShowPassword]       = useState(false)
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
    <main className="split-auth-shell">
      <style>{splitRegisterStyles}</style>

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
            <i className="bi bi-hospital" />
          </div>

          <h1 className="hero-title mb-4">
            Join
            <br />
            MediQueue! <span role="img" aria-label="wave">👋</span>
          </h1>

          <p className="hero-subtitle mb-0">
            Create your account in seconds to book appointments, track live
            clinic queues, and collaborate seamlessly with your care team.
          </p>
        </div>

        <div className="position-relative z-1 small" style={{ color: 'rgba(255,255,255,0.68)' }}>
          © {new Date().getFullYear()} MediQueue Clinic. All rights reserved.
        </div>
      </section>

      {/* RIGHT FORM PANEL */}
      <section className="split-form-pane" aria-labelledby="register-title">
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

          {/* Heading + Inline Login Prompt */}
          <div className="mb-4">
            <h2
              className="h3 fw-bold text-dark mb-2"
              id="register-title"
              style={{ letterSpacing: '-0.02em' }}
            >
              Create Account
            </h2>
            <p className="text-muted small mb-0" style={{ lineHeight: 1.55 }}>
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-dark fw-semibold text-decoration-underline"
              >
                Sign in here
              </Link>{' '}
              to access your workspace.
            </p>
          </div>

          <Alert type="danger" message={error} onClose={() => setError('')} />
          <Alert type="success" message={success} />

          <form onSubmit={handleSubmit}>
            {/* Interactive Role Selector */}
            <div className="row g-2 mb-3">
              <div className="col-6">
                <button
                  type="button"
                  className={`role-toggle-card d-flex align-items-center gap-2 ${
                    form.role === 'Patient' ? 'active' : ''
                  }`}
                  onClick={() => selectRole('Patient')}
                >
                  <div className="role-toggle-icon">
                    <i className="bi bi-person" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="fw-semibold text-dark small">Patient</div>
                    <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
                      Book & track visits
                    </div>
                  </div>
                </button>
              </div>

              <div className="col-6">
                <button
                  type="button"
                  className={`role-toggle-card d-flex align-items-center gap-2 ${
                    form.role === 'Doctor' ? 'active' : ''
                  }`}
                  onClick={() => selectRole('Doctor')}
                >
                  <div className="role-toggle-icon">
                    <i className="bi bi-person-badge" />
                  </div>
                  <div className="overflow-hidden">
                    <div className="fw-semibold text-dark small">Doctor</div>
                    <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
                      Manage consultations
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div className="underline-field-wrap mb-3">
              <label className="visually-hidden" htmlFor="register-name">
                Full name
              </label>
              <input
                id="register-name"
                name="fullName"
                className="underline-input"
                placeholder={isDoctor ? 'Full name (e.g. Jane Doe)' : 'Full name'}
                maxLength={300}
                value={form.fullName}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>

            {/* Email */}
            <div className="underline-field-wrap mb-3">
              <label className="visually-hidden" htmlFor="register-email">
                Email address
              </label>
              <input
                id="register-email"
                type="email"
                name="email"
                maxLength={512}
                className="underline-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            {/* Password & Confirm Password */}
            <div className="row g-3 mb-3">
              <div className="col-sm-6">
                <div className="underline-field-wrap">
                  <label className="visually-hidden" htmlFor="register-password">
                    Password
                  </label>
                  <input
                    id="register-password"
                    autoComplete="new-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="underline-input pe-4"
                    placeholder="Password (12+ chars)"
                    value={form.password}
                    onChange={handleChange}
                    required
                    minLength={12}
                    maxLength={72}
                  />
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-muted position-absolute top-50 end-0 translate-middle-y p-1 text-decoration-none"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>

              <div className="col-sm-6">
                <div className="underline-field-wrap">
                  <label className="visually-hidden" htmlFor="register-confirm-password">
                    Confirm password
                  </label>
                  <input
                    id="register-confirm-password"
                    autoComplete="new-password"
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    className="underline-input"
                    placeholder="Confirm password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                </div>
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
              <div className="doctor-inset-box mb-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="micro-label">Practitioner Verification</span>
                  <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Required for approval
                  </span>
                </div>

                <div className="row g-2 mb-2">
                  {/* Profile Photo Picker */}
                  <div className="col-sm-6">
                    <label
                      htmlFor="doctor-picture"
                      className={`file-drop-row ${profilePicture ? 'has-file' : ''}`}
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
                          {profilePicture ? profilePicture.name : 'Photo (JPG/PNG) *'}
                        </span>
                      </div>
                      <span className="text-primary fw-semibold" style={{ fontSize: '0.74rem' }}>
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
                    <label
                      htmlFor="doctor-certificate"
                      className={`file-drop-row ${certificateFile ? 'has-file' : ''}`}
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
                          {certificateFile ? certificateFile.name : 'License (PDF/IMG) *'}
                        </span>
                      </div>
                      <span className="text-primary fw-semibold" style={{ fontSize: '0.74rem' }}>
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
                  <label className="visually-hidden" htmlFor="doctor-bio">
                    Professional bio
                  </label>
                  <textarea
                    id="doctor-bio"
                    name="bio"
                    className="bio-textarea"
                    rows={2}
                    value={form.bio}
                    onChange={handleChange}
                    placeholder="Short bio: specialty, credentials, and experience *"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn-split-primary w-100 mt-2"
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
                'Create Account'
              )}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}