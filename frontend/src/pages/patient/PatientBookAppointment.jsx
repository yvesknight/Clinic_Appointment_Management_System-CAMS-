import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'

// ───helpers ────────────────────────────────────────────────────────────

//  the currency shown next to prices. ORIGINAL showed "$" for every price,
// but a Rwandan clinic charges in RWF. Change this one line if your team prefers another currency.
const CURRENCY = 'RWF'

//  shows nothing when the price is 0 (the database default), so a service
// whose price was never set does not look like it is free.
function formatPrice(price) {
  const amount = Number(price)
  return amount > 0 ? `${amount.toLocaleString()} ${CURRENCY}` : ''
}

// today's date in the patient's LOCAL time, as YYYY-MM-DD.
// new Date().toISOString().split('T')[0] used UTC. In Kigali (UTC+2)
// that is still "yesterday" between 00:00 and 02:00, so yesterday could be booked.
function todayLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().split('T')[0]
}

//"Cam Jones" → "CJ", for the doctor avatar.
function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('')
}

// one row of the summary card (icon, small label, value).
function SummaryRow({ icon, label, children }) {
  return (
    <div className="d-flex gap-3 mb-3">
      <i className={`bi ${icon} text-primary fs-5`} aria-hidden="true" />
      <div>
        <div className="text-muted small">{label}</div>
        <div className="fw-semibold">{children}</div>
      </div>
    </div>
  )
}

const NOT_CHOSEN = <span className="text-muted fw-normal">Not chosen yet</span>

export default function PatientBookAppointment() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedDoctorId = searchParams.get('doctorId')

  const [doctors, setDoctors]   = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })
  //  message shown when the doctors or services could not be loaded.
  const [loadError, setLoadError] = useState('')
  //  true once the booking succeeded. It blocks a second click during the 1.8 s redirect
  // (ORIGINAL: `saving` went back to false right away, so the button could be pressed again).
  const [booked, setBooked]     = useState(false)
  // true when the patient asks to pick a different doctor from the pre-selected one.
  const [changingDoctor, setChangingDoctor] = useState(false)
  //  remembers the redirect timer so it can be cancelled.
  const redirectTimer = useRef(null)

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
      setBooked(true) // NEW
      setMsg({ type: 'success', text: 'Appointment booked! Redirecting…' })
      //  setTimeout(() => navigate('/patient/appointments'), 1800)
      redirectTimer.current = setTimeout(() => navigate('/patient/appointments'), 1800)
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

  // Show the dropdown when no doctor is chosen yet, or when the patient clicked "Change doctor".
  const showDoctorSelect = !selectedDoctor || changingDoctor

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

                {/*  explains the empty service list instead of leaving an empty dropdown.
                    Services are created by the admin; none exist until then. */}
                {noServices && (
                  <div className="alert alert-warning" role="alert">
                    No consultation services are available yet, so appointments cannot be booked.
                    Ask the clinic administrator to add at least one service.
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    {/* label linked to its field with htmlFor/id (clicking the label focuses the field,
                        and screen readers announce it). Same for the other fields below. */}
                    <label htmlFor="bk-doctor" className="form-label fw-semibold">Doctor</label>

                    {showDoctorSelect ? (
                      //  this dropdown was always shown with every doctor, even after the
                      // patient had clicked "Book Appointment" on one specific doctor.
                      //  it now appears only when no doctor is chosen, or after "Change doctor".
                      <select id="bk-doctor" name="doctorId" className="form-select" value={form.doctorId}
                        onChange={e => {
                          handleChange(e)
                          if (e.target.value) setChangingDoctor(false)
                        }}
                        required>
                        <option value="">Select a doctor…</option>
                        {doctors.map(d => (
                          <option key={d.doctorId} value={d.doctorId}>
                            Dr. {d.fullName}{d.specializationName ? ` — ${d.specializationName}` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      //  the chosen doctor, shown as a card instead of a dropdown.
                      <div id="bk-doctor" className="d-flex align-items-center gap-3 p-3 rounded border bg-light">
                        <div
                          className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 fw-semibold"
                          style={{ width: 48, height: 48 }}
                          aria-hidden="true"
                        >
                          {getInitials(selectedDoctor.fullName)}
                        </div>
                        <div className="flex-grow-1">
                          <div className="fw-semibold">Dr. {selectedDoctor.fullName}</div>
                          <small className="text-muted">{selectedDoctor.specializationName ?? 'General'}</small>
                        </div>
                        <button type="button" className="btn btn-link btn-sm" onClick={() => setChangingDoctor(true)}>
                          Change doctor
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor="bk-service" className="form-label fw-semibold">Service</label>
                    {/*  disabled with a clear label when there are no services. */}
                    <select id="bk-service" name="serviceId" className="form-select" value={form.serviceId}
                      onChange={handleChange} required disabled={noServices}>
                      <option value="">{noServices ? 'No services available' : 'Select a service…'}</option>
                      {services.map(s => (
                        <option key={s.consultationServiceId} value={s.consultationServiceId}>
                          {/*  {s.name} ({s.durationMinutes} min — ${Number(s.price).toFixed(2)}) */}
                          {/*  RWF instead of "$", and no price when it was never set. */}
                          {s.name} ({s.durationMinutes} min{formatPrice(s.price) ? `, ${formatPrice(s.price)}` : ''})
                        </option>
                      ))}
                    </select>
                    {/* the service description, when the admin wrote one. */}
                    {selectedService?.description && (
                      <div className="form-text">{selectedService.description}</div>
                    )}
                  </div>

                  <div className="row g-3 mb-4">
                    <div className="col">
                      <label htmlFor="bk-date" className="form-label fw-semibold">Date</label>
                      {/* min={new Date().toISOString().split('T')[0]} (UTC date, see todayLocal above) */}
                      <input id="bk-date" type="date" name="date" className="form-control"
                        value={form.date} onChange={handleChange}
                        min={todayLocal()} required />
                    </div>
                    <div className="col">
                      <label htmlFor="bk-time" className="form-label fw-semibold">Time</label>
                      {/* step={900} makes the time picker move in 15-minute steps, and
                          is-invalid highlights a time that has already passed today.
                          step is only a hint: the doctor's real working hours must still be checked by the API. */}
                      <input id="bk-time" type="time" name="startTime"
                        className={`form-control${timeInPast ? ' is-invalid' : ''}`}
                        step={900}
                        value={form.startTime} onChange={handleChange} required />
                      {timeInPast && (
                        <div className="invalid-feedback">That time has already passed. Choose a later time.</div>
                      )}
                    </div>
                  </div>

                  {/*  disabled={saving} only, so an empty form could be submitted
                      (the browser still blocked it, but with a plain pop-up). */}
                  {/* disabled until the form is complete, valid and not already booked. */}
                  <button type="submit" className="btn btn-primary w-100" disabled={!canSubmit || noServices}>
                    {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Confirm Booking
                  </button>
                </form>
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

                <SummaryRow icon="bi-clock" label="Time">
                  {timeLabel || NOT_CHOSEN}
                </SummaryRow>

                <p className="text-muted small mb-0">
                  You can reschedule or cancel this appointment later from the Appointments page.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}