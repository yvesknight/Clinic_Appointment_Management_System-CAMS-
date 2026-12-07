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
    const daySchedules = schedules.filter((s) => s.dayOfWeek === startAt.getDay())
    const startMinutes = startAt.getHours() * 60 + startAt.getMinutes()
    const endMinutes   = endAt.getHours() * 60 + endAt.getMinutes()

    const fits = daySchedules.some(
      (s) => timeToMinutes(s.startTime) <= startMinutes && timeToMinutes(s.endTime) >= endMinutes
    )
    if (!fits) {
      if (daySchedules.length === 0) {
        return `Dr. is unavailable on ${dayNames[startAt.getDay()]}s. Please select another day.`
      }
      const windows = daySchedules
        .map((s) => `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`)
        .join(', ')
      return `Available hours on ${dayNames[startAt.getDay()]}: ${windows}.`
    }
  }

  const conflict = unavailability.find(
    (u) => new Date(u.startAt) < endAt && new Date(u.endAt) > startAt
  )
  if (conflict) {
    return `Doctor is unavailable during this time${conflict.reason ? ` (${conflict.reason})` : ''}.`
  }

  return null
}

const bookingStyles = `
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
  .btn-back-minimal {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    border: 1px solid #eef0f4;
    background: #ffffff;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-back-minimal:hover {
    background: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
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
  .schedule-hint {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    padding: 0.65rem 0.9rem;
    font-size: 0.82rem;
    color: #475569;
  }
  .slot-error-box {
    background-color: #fef2f2;
    border: 1px solid #fecaca;
    color: #dc2626;
    border-radius: 10px;
    padding: 0.7rem 0.9rem;
    font-size: 0.83rem;
  }
  .summary-avatar {
    width: 44px;
    height: 44px;
    border-radius: 11px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 0.9rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .btn-confirm-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.875rem;
    font-weight: 500;
    padding: 0.65rem 1.25rem;
    transition: background-color 0.15s ease;
  }
  .btn-confirm-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-confirm-minimal:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`

export default function PatientBookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedDoctorId = searchParams.get('doctorId')

  const [doctors, setDoctors]           = useState([])
  const [services, setServices]         = useState([])
  const [availability, setAvailability] = useState(null)
  const [loading, setLoading]           = useState(true)
  const [saving, setSaving]             = useState(false)
  const [msg, setMsg]                   = useState({ type: '', text: '' })
  const [slotError, setSlotError]       = useState('')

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
    ])
      .then(([dRes, sRes]) => {
        setDoctors(dRes.data)
        setServices(sRes.data.filter((s) => s.isActive))
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!form.doctorId) {
      setAvailability(null)
      return
    }
    patientService
      .getDoctorAvailability(form.doctorId)
      .then((r) => setAvailability(r.data))
  }, [form.doctorId])

  // Re-validate selected slot whenever date, time, service, or availability changes
  useEffect(() => {
    setSlotError('')
    if (!form.date || !form.startTime) return

    const service = services.find((s) => s.consultationServiceId === Number(form.serviceId))
    const durationMinutes = service?.durationMinutes ?? 30
    const startAt = new Date(`${form.date}T${form.startTime}`)
    const endAt   = new Date(startAt.getTime() + durationMinutes * 60000)

    const error = findAvailabilityError(availability, startAt, endAt)
    if (error) setSlotError(error)
  }, [form.date, form.startTime, form.serviceId, availability, services])

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const service = services.find((s) => s.consultationServiceId === Number(form.serviceId))
    if (!service) {
      setMsg({ type: 'danger', text: 'Please select a consultation service.' })
      return
    }

    const startAt = new Date(`${form.date}T${form.startTime}`)
    const endAt   = new Date(startAt.getTime() + service.durationMinutes * 60000)

    const error = findAvailabilityError(availability, startAt, endAt)
    if (error) {
      setSlotError(error)
      return
    }

    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      await patientService.bookAppointment({
        doctorId:  Number(form.doctorId),
        serviceId: Number(form.serviceId),
        startAt:   startAt.toISOString(),
        endAt:     endAt.toISOString(),
      })
      setMsg({
        type: 'success',
        text: 'Appointment request sent! Pending doctor approval. Redirecting…',
      })
      setTimeout(() => navigate('/patient/appointments'), 1800)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Booking failed.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  const selectedDoctor  = doctors.find((d) => String(d.doctorId) === String(form.doctorId))
  const selectedService = services.find((s) => String(s.consultationServiceId) === String(form.serviceId))

  const selectedDateObj = form.date ? new Date(`${form.date}T00:00`) : null
  const selectedDaySchedules = (availability?.schedules ?? []).filter(
    (s) => selectedDateObj && s.dayOfWeek === selectedDateObj.getDay()
  )

  const computedStart = form.date && form.startTime ? new Date(`${form.date}T${form.startTime}`) : null
  const computedEnd   = computedStart
    ? new Date(computedStart.getTime() + (selectedService?.durationMinutes ?? 30) * 60000)
    : null

  const doctorInitials = selectedDoctor?.fullName
    ? selectedDoctor.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'DR'

  return (
    <DashboardLayout>
      <style>{bookingStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-center gap-3 mb-4">
        <button
          type="button"
          className="btn-back-minimal"
          title="Back"
          onClick={() => navigate(-1)}
        >
          <i className="bi bi-arrow-left" />
        </button>
        <div>
          <div className="micro-label mb-1">New Consultation</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Book an Appointment
          </h4>
        </div>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Booking Form */}
        <div className="col-lg-7">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Consultation Details</span>
            </div>

            <form onSubmit={handleSubmit} className="p-4">
              {/* Doctor */}
              <div className="mb-3">
                <label className="form-label minimal-label">Specialist</label>
                <select
                  name="doctorId"
                  className="form-select minimal-input"
                  value={form.doctorId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a doctor…</option>
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>
                      Dr. {d.fullName}
                      {d.specializationName ? ` — ${d.specializationName}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Service */}
              <div className="mb-3">
                <label className="form-label minimal-label">Service</label>
                <select
                  name="serviceId"
                  className="form-select minimal-input"
                  value={form.serviceId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a service…</option>
                  {services.map((s) => (
                    <option key={s.consultationServiceId} value={s.consultationServiceId}>
                      {s.name} ({s.durationMinutes} min — ${Number(s.price).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Time */}
              <div className="row g-3 mb-3">
                <div className="col-sm-6">
                  <label className="form-label minimal-label">Date</label>
                  <input
                    type="date"
                    name="date"
                    className="form-control minimal-input"
                    value={form.date}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label minimal-label">Start Time</label>
                  <input
                    type="time"
                    name="startTime"
                    className="form-control minimal-input"
                    value={form.startTime}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Doctor's Working Hours Hint */}
              {form.doctorId && selectedDateObj && (
                <div className="schedule-hint mb-3 d-flex align-items-center gap-2">
                  <i className="bi bi-clock text-primary" />
                  <div>
                    {selectedDaySchedules.length === 0 && availability?.schedules.length > 0 ? (
                      <span>
                        No working hours set for{' '}
                        <strong className="text-dark">
                          {dayNames[selectedDateObj.getDay()]}s
                        </strong>
                        .
                      </span>
                    ) : selectedDaySchedules.length > 0 ? (
                      <span>
                        {dayNames[selectedDateObj.getDay()]} hours:{' '}
                        <strong className="text-dark">
                          {selectedDaySchedules
                            .map((s) => `${s.startTime.slice(0, 5)}–${s.endTime.slice(0, 5)}`)
                            .join(', ')}
                        </strong>
                      </span>
                    ) : (
                      <span>Flexible schedule on {dayNames[selectedDateObj.getDay()]}s.</span>
                    )}
                  </div>
                </div>
              )}

              {/* Inline Slot Conflict Warning */}
              {slotError && (
                <div className="slot-error-box mb-3 d-flex align-items-start gap-2">
                  <i className="bi bi-exclamation-circle mt-1 flex-shrink-0" />
                  <span>{slotError}</span>
                </div>
              )}

              {/* Footer Actions */}
              <div
                className="d-flex align-items-center justify-content-end gap-2 pt-3 mt-2"
                style={{ borderTop: '1px solid #f1f5f9' }}
              >
                <button
                  type="button"
                  className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
                  onClick={() => navigate(-1)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-confirm-minimal"
                  disabled={saving || !!slotError}
                >
                  {saving && <span className="spinner-border spinner-border-sm me-2" />}
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Booking Summary */}
        <div className="col-lg-5">
          <div className="surface-box p-4">
            <div className="micro-label mb-3">Booking Summary</div>

            {selectedDoctor ? (
              <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom" style={{ borderColor: '#f1f5f9' }}>
                <div className="summary-avatar">{doctorInitials}</div>
                <div className="overflow-hidden">
                  <div className="fw-bold text-dark text-truncate">
                    Dr. {selectedDoctor.fullName}
                  </div>
                  <div className="text-muted small text-truncate">
                    {selectedDoctor.specializationName ?? 'General Practice'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="pb-3 mb-3 border-bottom text-muted small" style={{ borderColor: '#f1f5f9' }}>
                Select a doctor to preview details
              </div>
            )}

            <div className="d-flex flex-column gap-2 small">
              <div className="d-flex justify-content-between">
                <span className="text-muted">Service</span>
                <span className="fw-medium text-dark text-end">
                  {selectedService ? selectedService.name : '—'}
                </span>
              </div>

              <div className="d-flex justify-content-between">
                <span className="text-muted">Duration</span>
                <span className="fw-medium text-dark">
                  {selectedService ? `${selectedService.durationMinutes} mins` : '—'}
                </span>
              </div>

              <div className="d-flex justify-content-between">
                <span className="text-muted">Date</span>
                <span className="fw-medium text-dark">
                  {selectedDateObj
                    ? selectedDateObj.toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>

              <div className="d-flex justify-content-between">
                <span className="text-muted">Time Window</span>
                <span className="fw-medium text-dark">
                  {computedStart && computedEnd
                    ? `${computedStart.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })} – ${computedEnd.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}`
                    : '—'}
                </span>
              </div>
            </div>

            {selectedService && (
              <div
                className="d-flex align-items-center justify-content-between pt-3 mt-3"
                style={{ borderTop: '1px solid #f1f5f9' }}
              >
                <span className="text-muted small fw-medium">Estimated Fee</span>
                <span className="fs-5 fw-bold text-dark">
                  ${Number(selectedService.price).toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}