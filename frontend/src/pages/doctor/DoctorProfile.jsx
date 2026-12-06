import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'
import { catalogService } from '../../services/catalogService'

export default function DoctorProfile() {
  const [profile, setProfile]           = useState(null)
  const [specializations, setSpecs]     = useState([])
  const [loading, setLoading]           = useState(true)
  const [saving, setSaving]             = useState(false)
  const [msg, setMsg]                   = useState({ type: '', text: '' })

  useEffect(() => {
    Promise.all([doctorService.getProfile(), catalogService.getSpecializations()])
      .then(([pRes, sRes]) => {
        setProfile(pRes.data)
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
      setMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setSaving(false)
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
      <h4 className="fw-bold mb-4">My Profile</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm">
        <div className="card-body">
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

            <button type="submit" className="btn btn-primary mt-4" disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
              Save Changes
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
