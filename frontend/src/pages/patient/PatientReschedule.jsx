import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

export default function PatientReschedule() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ date: '', startTime: '', endTime: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg]       = useState({ type: '', text: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    const newStartAt = new Date(`${form.date}T${form.startTime}`)
    const newEndAt   = new Date(`${form.date}T${form.endTime}`)

    if (newEndAt <= newStartAt) {
      setMsg({ type: 'danger', text: 'End time must be after start time.' })
      return
    }

    setSaving(true)
    try {
      await patientService.rescheduleAppointment(id, {
        newStartAt: newStartAt.toISOString(),
        newEndAt:   newEndAt.toISOString(),
      })
      setMsg({ type: 'success', text: 'Rescheduled! Redirecting…' })
      setTimeout(() => navigate('/patient/appointments'), 1500)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Reschedule failed.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left me-1" />Back
        </button>
        <h4 className="fw-bold mb-0">Reschedule Appointment #{id}</h4>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm" style={{ maxWidth: 480 }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">New Date</label>
              <input type="date" className="form-control" value={form.date}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                min={new Date().toISOString().split('T')[0]} required />
            </div>
            <div className="row g-3 mb-4">
              <div className="col">
                <label className="form-label fw-semibold">Start Time</label>
                <input type="time" className="form-control" value={form.startTime}
                  onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))} required />
              </div>
              <div className="col">
                <label className="form-label fw-semibold">End Time</label>
                <input type="time" className="form-control" value={form.endTime}
                  onChange={e => setForm(p => ({ ...p, endTime: e.target.value }))} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary w-100" disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
              Confirm Reschedule
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
