import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

// ─── helpers ────────────────────────────────────────────────────────────

// the database stores times in UTC, but a time sent by the API usually has NO
// "Z" at the end (for example "2026-12-08T13:00:00"). The browser then reads it as
// LOCAL time, so a Kigali patient would see 13:00 instead of 15:00.
// With this set to true, a time without "Z" or an offset is treated as UTC.
// If a booking shows the right time already, set it to false.
const API_TIMES_ARE_UTC = true

// turns the API's date text into a Date, or null when it is missing or invalid.
function parseApiDate(value) {
  if (!value) return null
  const text = String(value)
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(text)
  const date = new Date(API_TIMES_ARE_UTC && !hasZone ? `${text}Z` : text)
  return Number.isNaN(date.getTime()) ? null : date
}

// "Today" or "Tomorrow" for the two days that matter most, otherwise nothing.
function dayLabel(date) {
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return ''
}

// "8 Dec 2026, 3:00 PM", used in the cancel confirmation.
function formatWhen(appointment) {
  const date = parseApiDate(appointment.startAt)
  return date ? date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'the scheduled time'
}

export default function PatientAppointments() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading]           = useState(true)
  const [msg, setMsg]                   = useState({ type: '', text: '' })
  // message shown when the list could not be loaded.
  const [loadError, setLoadError]       = useState('')
  // id of the appointment being cancelled, so its button can show a spinner
  // and cannot be clicked twice.
  const [cancellingId, setCancellingId] = useState(null)

  // const load = () => {
  //   patientService.getAppointments().then(r => setAppointments(r.data)).finally(() => setLoading(false))
  // }
  // the original had no catch. If the request failed (expired login, server
  // error, API not running), the list stayed empty and the page said "No appointments
  // found", which hides the real problem. Now a failure shows its own message.
  function load(showSpinner = true) {
    if (showSpinner) setLoading(true)
    setLoadError('')
    return patientService
      .getAppointments()
      .then(r => {
        // if the answer is not a list, say so instead of crashing on .map().
        if (!Array.isArray(r.data)) {
          setLoadError('The server sent an answer this page cannot read. Please tell your developer team.')
          return
        }
        // soonest appointment first. The order of the API's answer is not guaranteed.
        const sorted = [...r.data].sort(
          (a, b) => (parseApiDate(a.startAt) ?? 0) - (parseApiDate(b.startAt) ?? 0)
        )
        setAppointments(sorted)
      })
      .catch(err => {
        // The status number (401, 500, ...) helps whoever has to fix it.
        setLoadError(
          err.response
            ? `Your appointments could not be loaded (error ${err.response.status}).`
            : 'Could not reach the server. Check your connection and try again.'
        )
      })
      .finally(() => setLoading(false))
  }

  // useEffect(load, [])
  // calls load inside a function, which is the usual pattern and keeps working
  // if load ever returns a value (React expects an effect to return nothing or a cleanup).
  useEffect(() => { load() }, []) // eslint-disable-line

  // async function handleCancel(id) { ... }
  // receives the whole appointment, so the confirmation can name the doctor
  // and the time instead of a generic question.
  async function handleCancel(appointment) {
    // if (!window.confirm('Cancel this appointment?')) return
    if (!window.confirm(`Cancel your appointment with ${appointment.doctorName} on ${formatWhen(appointment)}?`)) return

    setCancellingId(appointment.appointmentId) // remembers which appointment is being cancelled
    try {
      await patientService.cancelAppointment(appointment.appointmentId)
      setMsg({ type: 'success', text: 'Appointment cancelled.' })
      // load()
      // reloads quietly (no full-page spinner) so the table does not flash.
      await load(false)
    } catch (err) {
      // text: err.response?.data?.error ?? 'Cancel failed.'
      // a different message when the server could not be reached at all.
      setMsg({
        type: 'danger',
        text: err.response
          ? (err.response.data?.error ?? 'Cancel failed. Please try again.')
          : 'Could not reach the server. Check your connection and try again.',
      })
    } finally {
      setCancellingId(null) // the cancellation is finished
    }
  }

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="fw-bold mb-0">My Appointments</h4>
        {/* only the "Book New" button */}
        {/* a Refresh button next to it, so the patient can reload the list after
            booking or cancelling in another tab without reloading the whole page. */}
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm" onClick={() => load()} disabled={loading}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/patient/book')}>
            <i className="bi bi-plus me-1" />Book New
          </button>
        </div>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* error message with a retry button. The table is hidden while it shows. */}
      {loadError && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{loadError}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={() => load()}>Try again</button>
        </div>
      )}

      {/* how many appointments are listed. */}
      {!loading && !loadError && appointments.length > 0 && (
        <p className="text-muted small mb-2" aria-live="polite">
          {appointments.length} {appointments.length === 1 ? 'appointment' : 'appointments'}
        </p>
      )}

      {/* {loading ? <LoadingSpinner /> : ( ... )} */}
      {/* nothing is drawn when there is an error, because the alert above explains it. */}
      {loading ? <LoadingSpinner /> : !loadError && (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            {/* table-responsive lets the table scroll sideways on a phone instead of breaking the page. */}
            <div className="table-responsive">
              {/* align-middle centres the content vertically, because cells now have two lines. */}
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr><th>Doctor</th><th>Service</th><th>Date & Time</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {appointments.length === 0 ? (
                    // <tr><td colSpan={5} className="text-center text-muted py-4">No appointments found.</td></tr>
                    // an icon, a pointer to History (past and cancelled appointments may be listed there
                    // instead), and a button to book.
                    <tr>
                      <td colSpan={5} className="text-center text-muted py-5">
                        <i className="bi bi-calendar-x fs-1 d-block mb-2" aria-hidden="true" />
                        <p className="mb-1">No appointments to show.</p>
                        <p className="small mb-3">Past and cancelled appointments are in History.</p>
                        <button className="btn btn-primary btn-sm" onClick={() => navigate('/patient/book')}>
                          Book an appointment
                        </button>
                      </td>
                    </tr>
                  ) : appointments.map(a => {
                    // worked out once per row (the original called new Date(...) inline).
                    const start = parseApiDate(a.startAt)
                    const label = start ? dayLabel(start) : ''
                    const canChange = a.status === 'Confirmed' || a.status === 'Scheduled'
                    const cancelling = cancellingId === a.appointmentId

                    return (
                      <tr key={a.appointmentId}>
                        {/* <td>{a.doctorName}</td> */}
                        {/* bold name, and the specialization underneath when the API sends one.
                            'specializationName' is my guess at the field name; check the Network tab (F12). */}
                        <td>
                          <div className="fw-semibold">{a.doctorName}</div>
                          {a.specializationName && <small className="text-muted">{a.specializationName}</small>}
                        </td>

                        <td>{a.service}</td>

                        {/* <td>{new Date(a.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td> */}
                        {/* date and time on separate lines, a "Today" or "Tomorrow" pill, and the
                            UTC fix from parseApiDate. A missing or invalid date shows a dash instead of "Invalid Date". */}
                        <td>
                          {start ? (
                            <>
                              <div className="fw-semibold">
                                {start.toLocaleDateString([], { dateStyle: 'medium' })}
                                {label && (
                                  <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium ms-2">
                                    {label}
                                  </span>
                                )}
                              </div>
                              <small className="text-muted">{start.toLocaleTimeString([], { timeStyle: 'short' })}</small>
                            </>
                          ) : '—'}
                        </td>

                        <td><StatusBadge status={a.status} /></td>

                        {/* right-aligned and never wraps, so the two buttons stay on one line. */}
                        <td className="text-end text-nowrap">
                          {canChange && (
                            <>
                              {/* aria-label says which appointment the button belongs to,
                                  because a screen reader would otherwise read "Reschedule" for every row. */}
                              <button className="btn btn-sm btn-outline-primary me-1"
                                aria-label={`Reschedule appointment with ${a.doctorName}`}
                                onClick={() => navigate(`/patient/appointments/${a.appointmentId}/reschedule`)}>
                                Reschedule
                              </button>
                              {/* passes the whole appointment, and shows a spinner and disables the
                                  button while the cancellation is being sent. */}
                              <button className="btn btn-sm btn-outline-danger"
                                aria-label={`Cancel appointment with ${a.doctorName}`}
                                disabled={cancelling}
                                onClick={() => handleCancel(a)}>
                                {cancelling && <span className="spinner-border spinner-border-sm me-1" />}
                                Cancel
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
