import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

export default function PatientProfile() {
  const [profile, setProfile] = useState(null)
  const [form, setForm]       = useState({ fullName: '', phoneNumber: '', address: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  useEffect(() => {
    patientService.getProfile().then(r => {
      setProfile(r.data)
      setForm({
        fullName:    r.data.fullName    ?? '',
        phoneNumber: r.data.phoneNumber ?? '',
        address:     r.data.address     ?? '',
      })
    }).finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await patientService.updateProfile(form)
      setMsg({ type: 'success', text: 'Profile updated.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">My Profile</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm" style={{ maxWidth: 560 }}>
        <div className="card-body">
          <div className="mb-3">
            <label className="form-label text-muted small">Email (cannot be changed)</label>
            <input className="form-control bg-light" value={profile.email} readOnly />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Full Name</label>
              <input className="form-control" value={form.fullName}
                onChange={e => setForm(p => ({ ...p, fullName: e.target.value }))} required />
            </div>
            <div className="mb-3">
              <label className="form-label fw-semibold">Phone Number</label>
              <input className="form-control" value={form.phoneNumber}
                onChange={e => setForm(p => ({ ...p, phoneNumber: e.target.value }))} />
            </div>
            <div className="mb-4">
              <label className="form-label fw-semibold">Address</label>
              <textarea className="form-control" rows={3} value={form.address}
                onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary w-100" disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
              Save Changes
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
