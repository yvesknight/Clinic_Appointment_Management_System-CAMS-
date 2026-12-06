import { useEffect, useRef, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'
import { catalogService } from '../../services/catalogService'

export default function DoctorProfile() {
  const [profile, setProfile]       = useState(null)
  const [original, setOriginal]     = useState(null)
  const [specializations, setSpecs] = useState([])
  const [loading, setLoading]       = useState(true)
  const [editing, setEditing]       = useState(false)
  const [saving, setSaving]         = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [msg, setMsg]               = useState({ type: '', text: '' })
  const photoInputRef = useRef(null)

  useEffect(() => {
    Promise.all([doctorService.getProfile(), catalogService.getSpecializations()])
      .then(([pRes, sRes]) => {
        setProfile(pRes.data)
        setOriginal(pRes.data)
        setSpecs(sRes.data)
      })
      .catch(err => {
        setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Could not load your profile.' })
      })
      .finally(() => setLoading(false))
  }, [])

  function handleChange(e) {
    setProfile(prev => ({ ...prev, [e.target.name]: e.target.value }))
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
    try {
      const { data } = await doctorService.updateProfilePhoto(file)
      setProfile(prev => ({ ...prev, profilePicturePath: data.profilePicturePath }))
      setOriginal(prev => ({ ...prev, profilePicturePath: data.profilePicturePath }))
      setMsg({ type: 'success', text: 'Profile photo updated.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Photo upload failed.' })
    } finally {
      setUploadingPhoto(false)
      e.target.value = ''
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  if (!profile) {
    return (
      <DashboardLayout>
        <h4 className="fw-bold mb-4">My Profile</h4>
        <Alert type={msg.type || 'danger'} message={msg.text || 'Could not load your profile.'} onClose={() => setMsg({ type: '', text: '' })} />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="fw-bold mb-0">My Profile</h4>
        {!editing && (
          <button type="button" className="btn btn-primary btn-sm" onClick={startEditing}>
            <i className="bi bi-pencil me-1" />Edit Profile
          </button>
        )}
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex align-items-center gap-3 mb-4">
            {profile.profilePicturePath ? (
              <img
                src={profile.profilePicturePath}
                alt="Profile"
                className="rounded-circle border"
                style={{ width: 96, height: 96, objectFit: 'cover' }}
              />
            ) : (
              <div className="rounded-circle border d-flex align-items-center justify-content-center bg-light text-muted"
                style={{ width: 96, height: 96 }}>
                <i className="bi bi-person-fill" style={{ fontSize: '2.5rem' }} />
              </div>
            )}
            <div>
              <input
                type="file"
                accept="image/png,image/jpeg"
                ref={photoInputRef}
                className="d-none"
                onChange={handlePhotoSelected}
              />
              <button type="button" className="btn btn-outline-secondary btn-sm"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}>
                {uploadingPhoto ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-camera me-1" />}
                Change Photo
              </button>
              <p className="text-muted small mb-0 mt-1">JPG or PNG, up to 5 MB. Updates immediately.</p>
            </div>
          </div>

          <fieldset disabled={!editing}>
            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Full Name</label>
                  <input name="fullName" className="form-control" value={profile.fullName ?? ''} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Email</label>
                  <input type="email" name="email" className="form-control" value={profile.email ?? ''} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Phone</label>
                  <input name="phone" className="form-control" value={profile.phone ?? ''} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Specialization</label>
                  <select name="specializationId" className="form-select" value={profile.specializationId ?? ''} onChange={handleChange} required>
                    <option value="">Select…</option>
                    {specializations.map(s => (
                      <option key={s.specializationId} value={s.specializationId}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">License Number</label>
                  <input name="licenseNumber" className="form-control" value={profile.licenseNumber ?? ''} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold">Years of Experience</label>
                  <input type="number" name="yearsOfExperience" className="form-control" value={profile.yearsOfExperience ?? 0} onChange={handleChange} min={0} />
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold">Qualifications</label>
                  <textarea name="qualifications" className="form-control" rows={2} value={profile.qualifications ?? ''} onChange={handleChange} />
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold">Bio</label>
                  <textarea name="bio" className="form-control" rows={4} value={profile.bio ?? ''} onChange={handleChange} />
                </div>
              </div>

              {editing && (
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Save Changes
                  </button>
                  <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={cancelEditing}>
                    Cancel
                  </button>
                </div>
              )}
            </form>
          </fieldset>
        </div>
      </div>
    </DashboardLayout>
  )
}
