import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'
import { catalogService } from '../../services/catalogService'
import { resolveAssetUrl } from '../../services/api'

const doctorProfileStyles = `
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
  .doctor-avatar-xl {
    width: 84px;
    height: 84px;
    border-radius: 18px;
    object-fit: cover;
    border: 1px solid #eef0f4;
  }
  .doctor-avatar-fallback {
    width: 84px;
    height: 84px;
    border-radius: 18px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 700;
    font-size: 1.65rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #dbeafe;
  }
  .photo-trigger-btn {
    position: absolute;
    bottom: -6px;
    right: -6px;
    width: 30px;
    height: 30px;
    border-radius: 9px;
    background: #0f172a;
    color: #ffffff;
    border: 2px solid #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.8rem;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }
  .photo-trigger-btn:hover:not(:disabled) {
    background: #2563eb;
  }
  .spec-pill-badge {
    display: inline-block;
    font-size: 0.76rem;
    font-weight: 600;
    color: #2563eb;
    background-color: #eff6ff;
    border: 1px solid #dbeafe;
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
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
    transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .minimal-input:disabled {
    background-color: #f8fafc;
    border-color: #eef0f4;
    color: #334155;
    opacity: 1;
    cursor: default;
  }
  .btn-dark-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 0.55rem 1.1rem;
    transition: background-color 0.15s ease;
  }
  .btn-dark-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-dark-minimal:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`

export default function DoctorProfile() {
  const [profile, setProfile]               = useState(null)
  const [original, setOriginal]             = useState(null)
  const [specializations, setSpecs]         = useState([])
  const [loading, setLoading]               = useState(true)
  const [editing, setEditing]               = useState(false)
  const [saving, setSaving]                 = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [msg, setMsg]                       = useState({ type: '', text: '' })
  const photoInputRef = useRef(null)

  useEffect(() => {
    Promise.all([doctorService.getProfile(), catalogService.getSpecializations()])
      .then(([pRes, sRes]) => {
        setProfile(pRes.data)
        setOriginal(pRes.data)
        setSpecs(sRes.data)
      })
      .catch((err) => {
        setMsg({
          type: 'danger',
          text: err.response?.data?.error ?? 'Could not load your profile.',
        })
      })
      .finally(() => setLoading(false))
  }, [])

  function handleChange(e) {
    setProfile((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function startEditing() {
    setMsg({ type: '', text: '' })
    setEditing(true)
  }

  function cancelEditing() {
    setProfile(original)
    setEditing(false)
    setMsg({ type: '', text: '' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      await doctorService.updateProfile({
        fullName:          profile.fullName,
        email:             profile.email,
        phone:             profile.phone,
        specializationId:  Number(profile.specializationId),
        licenseNumber:     profile.licenseNumber,
        qualifications:    profile.qualifications,
        yearsOfExperience: Number(profile.yearsOfExperience),
        bio:               profile.bio,
      })
      setOriginal(profile)
      setEditing(false)
      setMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setSaving(false)
    }
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingPhoto(true)
    setMsg({ type: '', text: '' })
    try {
      const { data } = await doctorService.updateProfilePhoto(file)
      setProfile((prev) => ({ ...prev, profilePicturePath: data.profilePicturePath }))
      setOriginal((prev) => ({ ...prev, profilePicturePath: data.profilePicturePath }))
      setMsg({ type: 'success', text: 'Profile photo updated.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Photo upload failed.' })
    } finally {
      setUploadingPhoto(false)
      e.target.value = ''
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="mb-4">
          <div className="micro-label mb-1">Account</div>
          <h4 className="fw-bold text-dark mb-0">My Profile</h4>
        </div>
        <Alert
          type={msg.type || 'danger'}
          message={msg.text || 'Could not load your profile.'}
          onClose={() => setMsg({ type: '', text: '' })}
        />
      </DashboardLayout>
    )
  }

  const currentSpecName =
    specializations.find((s) => String(s.specializationId) === String(profile.specializationId))
      ?.name ?? 'General Practice'

  const initials =
    (profile.fullName || 'DR')
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()

  return (
    <DashboardLayout>
      <style>{doctorProfileStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Practitioner Account</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            My Profile
          </h4>
        </div>

        {!editing && (
          <button
            type="button"
            className="btn-dark-minimal d-flex align-items-center gap-2"
            onClick={startEditing}
          >
            <i className="bi bi-pencil" style={{ fontSize: '0.8rem' }} />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Practitioner Identity & Photo Card */}
        <div className="col-lg-4">
          <div className="surface-box p-4">
            <div className="d-flex flex-column align-items-center text-center pb-3 mb-3 border-bottom" style={{ borderColor: '#f1f5f9' }}>
              <div className="position-relative mb-3">
                {profile.profilePicturePath ? (
                  <img
                    src={resolveAssetUrl(profile.profilePicturePath)}
                    alt={profile.fullName}
                    className="doctor-avatar-xl"
                  />
                ) : (
                  <div className="doctor-avatar-fallback">{initials}</div>
                )}

                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  ref={photoInputRef}
                  className="d-none"
                  onChange={handlePhotoSelected}
                />
                <button
                  type="button"
                  title="Change Photo (JPG or PNG, max 5MB)"
                  className="photo-trigger-btn"
                  disabled={uploadingPhoto}
                  onClick={() => photoInputRef.current?.click()}
                >
                  {uploadingPhoto ? (
                    <span className="spinner-border spinner-border-sm" style={{ width: 12, height: 12 }} />
                  ) : (
                    <i className="bi bi-camera" />
                  )}
                </button>
              </div>

              <h6 className="fw-bold text-dark mb-1">Dr. {profile.fullName}</h6>
              <div className="mb-2">
                <span className="spec-pill-badge">{currentSpecName}</span>
              </div>
              <p className="text-muted mb-0" style={{ fontSize: '0.75rem' }}>
                Click camera icon to update photo (JPG/PNG, max 5 MB)
              </p>
            </div>

            {/* Key Credentials Summary */}
            <div className="d-flex flex-column gap-2 small pb-3 mb-3 border-bottom" style={{ borderColor: '#f1f5f9' }}>
              <div className="d-flex align-items-center justify-content-between">
                <span className="text-muted">License No.</span>
                <span className="fw-medium text-dark">
                  {profile.licenseNumber || '—'}
                </span>
              </div>
              <div className="d-flex align-items-center justify-content-between">
                <span className="text-muted">Experience</span>
                <span className="fw-medium text-dark">
                  {profile.yearsOfExperience ?? 0}{' '}
                  {Number(profile.yearsOfExperience) === 1 ? 'year' : 'years'}
                </span>
              </div>
            </div>

            {/* Quick Navigation Links */}
            <div className="d-flex flex-column gap-1">
              <Link
                to="/doctor/schedules"
                className="d-flex align-items-center justify-content-between text-decoration-none small fw-medium text-muted py-1"
              >
                <span>
                  <i className="bi bi-clock me-2" />
                  Manage Availability
                </span>
                <i className="bi bi-chevron-right" style={{ fontSize: '0.75rem' }} />
              </Link>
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

        {/* RIGHT COLUMN: Profile Details Form */}
        <div className="col-lg-8">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">
                Professional & Contact Details
              </span>
              {editing ? (
                <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium">
                  Editing mode
                </span>
              ) : (
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                  Read-only
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-4">
              <fieldset disabled={!editing} className="border-0 p-0 m-0">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label minimal-label">Full Name</label>
                    <input
                      name="fullName"
                      className="form-control minimal-input"
                      value={profile.fullName ?? ''}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label minimal-label">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      className="form-control minimal-input"
                      value={profile.email ?? ''}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label minimal-label">Phone Number</label>
                    <input
                      name="phone"
                      className="form-control minimal-input"
                      placeholder="e.g. +250 788 000 000"
                      value={profile.phone ?? ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label minimal-label">Specialization</label>
                    <select
                      name="specializationId"
                      className="form-select minimal-input"
                      value={profile.specializationId ?? ''}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select specialization…</option>
                      {specializations.map((s) => (
                        <option key={s.specializationId} value={s.specializationId}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label minimal-label">License Number</label>
                    <input
                      name="licenseNumber"
                      className="form-control minimal-input"
                      value={profile.licenseNumber ?? ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label minimal-label">Years of Experience</label>
                    <input
                      type="number"
                      name="yearsOfExperience"
                      className="form-control minimal-input"
                      value={profile.yearsOfExperience ?? 0}
                      onChange={handleChange}
                      min={0}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label minimal-label">Qualifications</label>
                    <textarea
                      name="qualifications"
                      className="form-control minimal-input"
                      rows={2}
                      placeholder="e.g. MD, MBBS, Fellowship in Cardiology…"
                      value={profile.qualifications ?? ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label minimal-label">Professional Bio</label>
                    <textarea
                      name="bio"
                      className="form-control minimal-input"
                      rows={4}
                      placeholder="Brief overview of your clinical focus and experience…"
                      value={profile.bio ?? ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </fieldset>

              {editing && (
                <div
                  className="d-flex align-items-center justify-content-end gap-2 pt-3 mt-4"
                  style={{ borderTop: '1px solid #f1f5f9' }}
                >
                  <button
                    type="button"
                    className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
                    disabled={saving}
                    onClick={cancelEditing}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-dark-minimal"
                    disabled={saving}
                  >
                    {saving && <span className="spinner-border spinner-border-sm me-2" />}
                    Save Changes
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}