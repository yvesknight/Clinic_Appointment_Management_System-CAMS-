import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function timeToMinutes(hhmmss) {
  const [h, m] = hhmmss.split(':').map(Number)
  return h * 60 + m
}

/** Null means "no restriction configured for this doctor". */
function findAvailabilityError(availability, startAt, endAt) {
  if (!availability) return null

  const { schedules, unavailability } = availability

  if (schedules.length > 0) {
    const daySchedules = schedules.filter(s => s.dayOfWeek === startAt.getDay())
    const startMinutes = startAt.getHours() * 60 + startAt.getMinutes()
    const endMinutes   = endAt.getHours() * 60 + endAt.getMinutes()

    const fits = daySchedules.some(s =>
      timeToMinutes(s.startTime) <= startMinutes && timeToMinutes(s.endTime) >= endMinutes
    )
    if (!fits) {
      if (daySchedules.length === 0) {
        return `The doctor doesn't work on ${dayNames[startAt.getDay()]}s. Please pick another day.`
      }
      const windows = daySchedules.map(s => `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`).join(', ')
      return `The doctor is only available on ${dayNames[startAt.getDay()]} during: ${windows}.`
    }
  }

  const conflict = unavailability.find(u =>
    new Date(u.startAt) < endAt && new Date(u.endAt) > startAt
  )
  if (conflict) {
    return `The doctor marked that time as unavailable${conflict.reason ? ` (${conflict.reason})` : ''}. Please pick another slot.`
  }

  return null
}

export default function PatientBookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedDoctorId = searchParams.get('doctorId')

  const [doctors, setDoctors]         = useState([])
  const [services, setServices]       = useState([])
  const [availability, setAvailability] = useState(null)
  const [loading, setLoading]         = useState(true)
  const [saving, setSaving]           = useState(false)
  const [msg, setMsg]                 = useState({ type: '', text: '' })
  const [slotError, setSlotError]     = useState('')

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

  useEffect(() => {
    if (!form.doctorId) { setAvailability(null); return }
    patientService.getDoctorAvailability(form.doctorId).then(r => setAvailability(r.data))
  }, [form.doctorId])

  // Re-validate the picked slot whenever the date, time, service, or doctor's availability changes.
  useEffect(() => {
    setSlotError('')
    if (!form.date || !form.startTime) return

    const service = services.find(s => s.consultationServiceId === Number(form.serviceId))
    const durationMinutes = service?.durationMinutes ?? 30
    const startAt = new Date(`${form.date}T${form.startTime}`)
    const endAt   = new Date(startAt.getTime() + durationMinutes * 60000)

    const error = findAvailabilityError(availability, startAt, endAt)
    if (error) setSlotError(error)
  }, [form.date, form.startTime, form.serviceId, availability, services])

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const service = services.find(s => s.consultationServiceId === Number(form.serviceId))
    if (!service) { setMsg({ type: 'danger', text: 'Please select a service.' }); return }

    const startAt = new Date(`${form.date}T${form.startTime}`)
    const endAt   = new Date(startAt.getTime() + service.durationMinutes * 60000)

    const error = findAvailabilityError(availability, startAt, endAt)
    if (error) { setSlotError(error); return }

    setSaving(true)
    try {
      await patientService.bookAppointment({
        doctorId:  Number(form.doctorId),
        serviceId: Number(form.serviceId),
        startAt:   startAt.toISOString(),
        endAt:     endAt.toISOString(),
      })
      setMsg({ type: 'success', text: 'Appointment request sent! The doctor still needs to approve it. Redirecting…' })
      setTimeout(() => navigate('/patient/appointments'), 1800)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Booking failed.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  const selectedDaySchedules = (availability?.schedules ?? []).filter(
    s => form.date && s.dayOfWeek === new Date(`${form.date}T00:00`).getDay()
  )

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

            <div className="row g-3 mb-2">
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

            {form.doctorId && form.date && (
              <p className="small text-muted mb-3">
                {selectedDaySchedules.length === 0 && availability?.schedules.length > 0
                  ? <>The doctor hasn't set working hours for {dayNames[new Date(`${form.date}T00:00`).getDay()]}s.</>
                  : selectedDaySchedules.length > 0 && (
                      <>Working hours for {dayNames[new Date(`${form.date}T00:00`).getDay()]}: {
                        selectedDaySchedules.map(s => `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`).join(', ')
                      }</>
                    )
                }
              </p>
            )}

            <Alert type="danger" message={slotError} onClose={() => setSlotError('')} />

            <button type="submit" className="btn btn-primary w-100 mt-2" disabled={saving || !!slotError}>
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
              Confirm Booking
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
