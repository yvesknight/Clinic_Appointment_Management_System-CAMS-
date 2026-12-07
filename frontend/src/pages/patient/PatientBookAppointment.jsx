import { useEffect, useRef, useState } from 'react'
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

  //  clean up the redirect timer if the patient leaves the page first.
  useEffect(() => () => clearTimeout(redirectTimer.current), [])

  // the request lived directly inside useEffect, with no catch.
  //  moved into a function so the "Try again" button can call it, and
  // a failure now shows a message instead of an empty form that looks broken.
  function loadData() {
    setLoading(true)
    setLoadError('')
    return Promise.all([
      patientService.findDoctors({}),
      catalogService.getConsultationServices(),
    ]).then(([dRes, sRes]) => {
      setDoctors(dRes.data)
      //  setServices(sRes.data.filter(s => s.isActive))
      // field at all. With the original line, a missing field hid EVERY service.
      setServices(sRes.data.filter(s => s.isActive !== false))

      // if the doctor in the URL is not in the list (for example a wrong id),
      // clear it so the patient picks from the dropdown instead of seeing a blank field.
      if (
        preselectedDoctorId &&
        !dRes.data.some(d => String(d.doctorId) === String(preselectedDoctorId))
      ) {
        setForm(prev => ({ ...prev, doctorId: '' }))
      }
    })
      .catch(() => setLoadError('The booking form could not be loaded. Check your connection and try again.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadData() }, []) // eslint-disable-line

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

  // ─── values worked out from the form, used by the summary and validation ───
  const selectedDoctor  = doctors.find(d => String(d.doctorId) === String(form.doctorId))
  const selectedService = services.find(s => s.consultationServiceId === Number(form.serviceId))
  const startAt = form.date && form.startTime ? new Date(`${form.date}T${form.startTime}`) : null
  const startIsValid = Boolean(startAt) && !Number.isNaN(startAt.getTime())
  const endAt = startIsValid && selectedService
    ? new Date(startAt.getTime() + selectedService.durationMinutes * 60000)
    : null
  // The date picker already blocks past DAYS; this also catches an earlier time today.
  const timeInPast = startIsValid && startAt < new Date()
  const noServices = services.length === 0
  // The Confirm button stays disabled until everything needed is filled in.
  const canSubmit = Boolean(selectedDoctor && selectedService && startIsValid && !timeInPast) && !saving && !booked

  const dateLabel = startIsValid
    ? startAt.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : ''
  const clock = { hour: '2-digit', minute: '2-digit' }
  const timeLabel = startIsValid
    ? `${startAt.toLocaleTimeString([], clock)}${endAt ? ` to ${endAt.toLocaleTimeString([], clock)}` : ''}`
    : ''

  async function handleSubmit(e) {
    e.preventDefault()

    //  const service = services.find(s => s.consultationServiceId === Number(form.serviceId))
    //           if (!service) { setMsg({ type: 'danger', text: 'Please select a service.' }); return }
    //           const startAt = new Date(`${form.date}T${form.startTime}`)
    //           const endAt   = new Date(startAt.getTime() + service.durationMinutes * 60000)
    // protect against a form submitted with the Enter key.
    if (!selectedDoctor)  { setMsg({ type: 'danger', text: 'Please select a doctor.' }); return }
    if (!selectedService) { setMsg({ type: 'danger', text: 'Please select a service.' }); return }
    if (!canSubmit) return

    const error = findAvailabilityError(availability, startAt, endAt)
    if (error) { setSlotError(error); return }

    setSaving(true)
    try {
      await patientService.bookAppointment({
        doctorId:  Number(form.doctorId),
        serviceId: Number(form.serviceId),
        // times are sent in UTC. The database also stores UTC (SYSUTCDATETIME),
        // so the backend should treat StartAt and EndAt as UTC too.
        startAt:   startAt.toISOString(),
        endAt:     endAt.toISOString(),
      })
      setMsg({ type: 'success', text: 'Appointment request sent! The doctor still needs to approve it. Redirecting…' })
      setTimeout(() => navigate('/patient/appointments'), 1800)
    } catch (err) {
      // text: err.response?.data?.error ?? 'Booking failed.'
      // a different message when the server could not be reached at all,
      // and a clearer fallback when the server answered without a message.
      const data = err.response?.data
      setMsg({
        type: 'danger',
        text: err.response
          ? (data?.error ?? data?.message ?? 'Booking failed. Please try again.')
          : 'Could not reach the server. Check your connection and try again.',
      })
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

      {/*  load error with a retry button. */}
      {loadError && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{loadError}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={loadData}>Try again</button>
        </div>
      )}

      {/*  a single card with maxWidth 560, leaving the right side of the page empty. */}
      {/*  two columns. The form is on the left, and a live summary on the right.
          On small screens the summary moves below the form. */}
      {!loadError && (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm">
              <div className="card-body">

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
          </div>

          {/*  live summary. It fills in as the patient completes the form, so they can
              check everything before confirming. */}
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm position-sticky" style={{ top: 16 }}>
              <div className="card-body">
                <h6 className="fw-bold mb-3">Appointment summary</h6>

                <SummaryRow icon="bi-person-badge" label="Doctor">
                  {selectedDoctor ? (
                    <>
                      Dr. {selectedDoctor.fullName}
                      <div className="text-muted small fw-normal">{selectedDoctor.specializationName ?? 'General'}</div>
                    </>
                  ) : NOT_CHOSEN}
                </SummaryRow>

                <SummaryRow icon="bi-clipboard2-pulse" label="Service">
                  {selectedService ? (
                    <>
                      {selectedService.name}
                      <div className="text-muted small fw-normal">
                        {selectedService.durationMinutes} min
                        {formatPrice(selectedService.price) ? `, ${formatPrice(selectedService.price)}` : ''}
                      </div>
                    </>
                  ) : NOT_CHOSEN}
                </SummaryRow>

                <SummaryRow icon="bi-calendar3" label="Date">
                  {dateLabel || NOT_CHOSEN}
                </SummaryRow>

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
      )}
    </DashboardLayout>
  )
}