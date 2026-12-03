import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'

export default function PatientBookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedDoctorId = searchParams.get('doctorId')

  const [doctors, setDoctors]   = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })

  const [form, setForm] = useState({
    doctorId:  preselectedDoctorId ?? '',
    serviceId: '',
    date:      '',
    startTime: '',
  })

  useEffect(() => {
    Promise.all([
      patientService.findDoctors({}),
      catalogService.getConsultationServices(),
    ]).then(([dRes, sRes]) => {
      setDoctors(dRes.data)
      setServices(sRes.data.filter(s => s.isActive))
    }).finally(() => setLoading(false))
  }, [])

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const service = services.find(s => s.consultationServiceId === Number(form.serviceId))
    if (!service) { setMsg({ type: 'danger', text: 'Please select a service.' }); return }

    const startAt = new Date(`${form.date}T${form.startTime}`)
    const endAt   = new Date(startAt.getTime() + service.durationMinutes * 60000)

    setSaving(true)
    try {
      await patientService.bookAppointment({
        doctorId:  Number(form.doctorId),
        serviceId: Number(form.serviceId),
        startAt:   startAt.toISOString(),
        endAt:     endAt.toISOString(),
      })
      setMsg({ type: 'success', text: 'Appointment booked! Redirecting…' })
      setTimeout(() => navigate('/patient/appointments'), 1800)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Booking failed.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left me-1" />Back
        </button>
        <h4 className="fw-bold mb-0">Book an Appointment</h4>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm" style={{ maxWidth: 560 }}>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Doctor</label>
              <select name="doctorId" className="form-select" value={form.doctorId}
                onChange={handleChange} required>
                <option value="">Select a doctor…</option>
                {doctors.map(d => (
                  <option key={d.doctorId} value={d.doctorId}>
                    Dr. {d.fullName}{d.specializationName ? ` — ${d.specializationName}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Service</label>
              <select name="serviceId" className="form-select" value={form.serviceId}
                onChange={handleChange} required>
                <option value="">Select a service…</option>
                {services.map(s => (
                  <option key={s.consultationServiceId} value={s.consultationServiceId}>
                    {s.name} ({s.durationMinutes} min — ${Number(s.price).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div className="row g-3 mb-4">
              <div className="col">
                <label className="form-label fw-semibold">Date</label>
                <input type="date" name="date" className="form-control"
                  value={form.date} onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]} required />
              </div>
              <div className="col">
                <label className="form-label fw-semibold">Time</label>
                <input type="time" name="startTime" className="form-control"
                  value={form.startTime} onChange={handleChange} required />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100" disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
              Confirm Booking
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
