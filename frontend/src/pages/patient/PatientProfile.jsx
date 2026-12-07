import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

const profileStyles = `
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .surface-box {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
  }
  .profile-avatar-lg {
    width: 64px;
    height: 64px;
    border-radius: 16px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 700;
    font-size: 1.35rem;
    display: flex;
    align-items: center;
    justify-content: center;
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
  .minimal-input-readonly {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    color: #64748b;
    cursor: not-allowed;
  }
  .btn-save-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.875rem;
    font-weight: 500;
    padding: 0.6rem 1.25rem;
    transition: background-color 0.15s ease;
  }
  .btn-save-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-save-minimal:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`

export default function PatientProfile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm]       = useState({ fullName: '', phoneNumber: '', address: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  useEffect(() => {
    patientService
      .getProfile()
      .then((r) => {
        setProfile(r.data)
        setForm({
          fullName:    r.data.fullName    ?? '',
          phoneNumber: r.data.phoneNumber ?? '',
          address:     r.data.address     ?? '',
        })
      })
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      await patientService.updateProfile(form)
      setProfile((prev) => ({ ...prev, ...form }))
      setMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    if (!profile) return
    setForm({
      fullName:    profile.fullName    ?? '',
      phoneNumber: profile.phoneNumber ?? '',
      address:     profile.address     ?? '',
    })
    setMsg({ type: '', text: '' })
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  const initials =
    (form.fullName || profile?.fullName || 'P')
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

  const isDirty =
    form.fullName !== (profile?.fullName ?? '') ||
    form.phoneNumber !== (profile?.phoneNumber ?? '') ||
    form.address !== (profile?.address ?? '')

  return (
    <DashboardLayout>
      <style>{profileStyles}</style>

      {/* Header */}
      <div className="mb-4">
        <div className="micro-label mb-1">Account</div>
        <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
          My Profile
        </h4>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Identity Summary Card */}
        <div className="col-lg-4">
          <div className="surface-box p-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="profile-avatar-lg flex-shrink-0">{initials}</div>
              <div className="overflow-hidden">
                <h6 className="fw-bold text-dark mb-1 text-truncate">
                  {form.fullName || 'Patient'}
                </h6>
                <div className="text-muted small text-truncate">{profile.email}</div>
              </div>
            </div>

            <div
              className="pt-3 mt-3 d-flex flex-column gap-2"
              style={{ borderTop: '1px solid #f1f5f9' }}
            >
              <div className="d-flex align-items-center justify-content-between small">
                <span className="text-muted">Role</span>
                <span className="fw-medium text-dark">Patient</span>
              </div>
              <div className="d-flex align-items-center justify-content-between small">
                <span className="text-muted">Account Status</span>
                <span className="text-success fw-medium">
                  <i className="bi bi-dot fs-5 align-middle" />
                  Active
                </span>
              </div>
            </div>

            <div
              className="pt-3 mt-3"
              style={{ borderTop: '1px solid #f1f5f9' }}
            >
              <Link
                to="/security"
                className="d-flex align-items-center justify-content-between text-decoration-none small fw-medium text-muted py-1"
              >
                <span>
                  <i className="bi bi-shield-lock me-2" />
                  Password & Security
                </span>
                <i className="bi bi-chevron-right" style={{ fontSize: '0.75rem' }} />
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Personal Details Form */}
        <div className="col-lg-8">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Personal Information</span>
              {isDirty && (
                <span className="badge rounded-pill bg-warning bg-opacity-10 text-warning fw-medium">
                  Unsaved changes
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-4">
              <div className="row g-3">
                {/* Read-only Email */}
                <div className="col-md-6">
                  <label className="form-label minimal-label d-flex align-items-center gap-1">
                    <span>Email Address</span>
                    <i
                      className="bi bi-lock text-muted"
                      title="Email cannot be changed"
                      style={{ fontSize: '0.75rem' }}
                    />
                  </label>
                  <input
                    type="email"
                    className="form-control minimal-input minimal-input-readonly"
                    value={profile.email}
                    readOnly
                  />
                </div>

                {/* Full Name */}
                <div className="col-md-6">
                  <label className="form-label minimal-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control minimal-input"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    required
                  />
                </div>

                {/* Phone Number */}
                <div className="col-md-6">
                  <label className="form-label minimal-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control minimal-input"
                    placeholder="e.g. +250 788 000 000"
                    value={form.phoneNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, phoneNumber: e.target.value }))
                    }
                  />
                </div>

                {/* Address */}
                <div className="col-12">
                  <label className="form-label minimal-label">Address</label>
                  <textarea
                    className="form-control minimal-input"
                    rows={3}
                    placeholder="Street, city, or district…"
                    value={form.address}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, address: e.target.value }))
                    }
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div
                className="d-flex align-items-center justify-content-end gap-2 pt-3 mt-4"
                style={{ borderTop: '1px solid #f1f5f9' }}
              >
                {isDirty && (
                  <button
                    type="button"
                    className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
                    onClick={handleReset}
                    disabled={saving}
                  >
                    Discard
                  </button>
                )}
                <button
                  type="submit"
                  className="btn-save-minimal"
                  disabled={saving || !isDirty}
                >
                  {saving && (
                    <span className="spinner-border spinner-border-sm me-2" />
                  )}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}