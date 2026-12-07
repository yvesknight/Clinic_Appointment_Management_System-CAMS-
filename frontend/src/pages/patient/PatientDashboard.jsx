import { useEffect, useState } from 'react'
// useNavigate is needed for the new Reschedule, Book and Find a Doctor buttons.
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatCard from '../../components/shared/StatCard'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

// ─── helpers ─────────────────────────────────────────────────────────────────

// The database stores times in UTC, but the API usually sends them without a "Z"
// (for example "2026-12-08T13:00:00"). The browser then reads them as LOCAL time,
// so a patient in Kigali would see 13:00 instead of 15:00.
// With this set to true, a time without "Z" or an offset is treated as UTC.
// It is the same switch as in PatientAppointments.jsx; keep the two in step.
// If a booking already shows the right time, set it to false.
const API_TIMES_ARE_UTC = true

// Turns the API's date text into a Date, or null when it is missing or invalid.
function parseApiDate(value) {
  if (!value) return null
  const text = String(value)
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(text)
  const date = new Date(API_TIMES_ARE_UTC && !hasZone ? `${text}Z` : text)
  return Number.isNaN(date.getTime()) ? null : date
}

// "Good morning", "Good afternoon" or "Good evening", by the patient's local time.
function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// "Today", "Tomorrow" or "In 5 days". Empty for a date that has already passed.
function relativeDay(date) {
  const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000)
  if (days < 0) return ''
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

// "8 Dec 2026, 3:00 PM", used in the cancel confirmation.
function formatWhen(value) {
  const date = parseApiDate(value)
  return date ? date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'the scheduled time'
}

export default function PatientDashboard() {
  const navigate = useNavigate()
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg]         = useState({ type: '', text: '' })
  // Message shown when the dashboard could not be loaded.
  const [loadError, setLoadError] = useState('')
  // True while a cancellation is being sent, so the button cannot be clicked twice.
  const [cancelling, setCancelling] = useState(false)

  // Without error handling, a failed request left `data` empty and the page then crashed
  // (a blank screen) when it tried to read data.fullName. A failure now shows a message
  // with a retry button instead.
  function load(showSpinner = true) {
    if (showSpinner) setLoading(true)
    setLoadError('')
    return patientService
      .getDashboard()
      .then(r => setData(r.data))
      .catch(err => {
        // The status number (401, 500, ...) helps whoever has to fix it.
        setLoadError(
          err.response
            ? `Your dashboard could not be loaded (error ${err.response.status}).`
            : 'Could not reach the server. Check your connection and try again.'
        )
      })
      .finally(() => setLoading(false))
  }

  // Calls load inside a function, which is the usual pattern and keeps working
  // if load ever returns a value (React expects an effect to return nothing or a cleanup).
  useEffect(() => { load() }, []) // eslint-disable-line

  // Receives the whole appointment, so the confirmation can name the doctor and the
  // time instead of asking a generic question.
  async function handleCancel(appointment) {
    if (!window.confirm(`Cancel your appointment with ${appointment.doctorName} on ${formatWhen(appointment.startAt)}?`)) return

    setCancelling(true)
    try {
      await patientService.cancelAppointment(appointment.appointmentId)
      setMsg({ type: 'success', text: 'Appointment cancelled.' })
      // Reloads quietly (no full-page spinner) so the cards update without a flash.
      await load(false)
    } catch (err) {
      setMsg({
        type: 'danger',
        text: err.response
          ? (err.response.data?.error ?? 'Cancel failed. Please try again.')
          : 'Could not reach the server. Check your connection and try again.',
      })
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  // Shown instead of the dashboard when the request failed or returned nothing.
  if (loadError || !data) {
    return (
      <DashboardLayout>
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{loadError || 'Your dashboard is not available right now.'}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={() => load()}>Try again</button>
        </div>
      </DashboardLayout>
    )
  }

  // Worked out once, so the markup below stays readable.
  const next = data.next
  const nextStart = next ? parseApiDate(next.startAt) : null
  const nextRelative = nextStart ? relativeDay(nextStart) : ''
  // If the API sends no list at all, treat it as empty instead of crashing on .map().
  const recent = data.recent ?? []
  // The first name only: "Drew Jones" becomes "Drew".
  const firstName = (data.fullName ?? '').split(' ')[0]

  return (
    <DashboardLayout>
      <div className="mb-4">
        {/* A greeting that follows the time of day, instead of a fixed "Welcome". */}
        <h4 className="fw-bold mb-0">{greeting()}{firstName ? `, ${firstName}` : ''}</h4>
        {/* A full, readable date ("Monday, 7 December 2026") instead of toDateString()'s "Mon Dec 07 2026". */}
        <small className="text-muted">
          {new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </small>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-3 mb-4">
        <div className="col-md-4"><StatCard title="Upcoming"  value={data.upcomingCount}  icon="bi-calendar-check" color="primary" /></div>
        <div className="col-md-4"><StatCard title="Completed" value={data.completedCount} icon="bi-check-circle"   color="success" /></div>
        <div className="col-md-4"><StatCard title="Cancelled" value={data.cancelledCount} icon="bi-x-circle"       color="danger"  /></div>
      </div>

      {/* Next appointment */}
      {next ? (
        <div className="card border-0 shadow-sm mb-4 border-start border-primary border-4">
          <div className="card-body d-flex align-items-center flex-wrap gap-3">
            {/* A small calendar tile with the month and day, so the date is the first thing the eye finds. */}
            {nextStart && (
              <div className="rounded-3 bg-primary text-white text-center px-3 py-2 flex-shrink-0" style={{ minWidth: 64 }}>
                <div className="small">{nextStart.toLocaleDateString([], { month: 'short' })}</div>
                <div className="fs-3 fw-bold lh-1">{nextStart.getDate()}</div>
              </div>
            )}

            <div className="flex-grow-1">
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="text-muted small">Next Appointment</span>
                {/* "Today", "Tomorrow" or "In 5 days" as a pill. */}
                {nextRelative && (
                  <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium">{nextRelative}</span>
                )}
              </div>
              <h6 className="fw-bold mb-0">{next.doctorName}</h6>
              {/* Specialization and service on their own lines, instead of one line joined by a dot. */}
              {next.specialization && <small className="text-muted d-block">{next.specialization}</small>}
              <small className="text-muted d-block">{next.service}</small>
            </div>

            <div className="text-end">
              {nextStart ? (
                <>
                  <div className="fw-semibold">{nextStart.toLocaleDateString([], { weekday: 'long' })}</div>
                  <div className="text-muted small mb-1">{nextStart.toLocaleTimeString([], { timeStyle: 'short' })}</div>
                </>
              ) : (
                // A missing or invalid date shows a dash instead of "Invalid Date".
                <div className="fw-semibold">—</div>
              )}
              <StatusBadge status={next.status} />
            </div>

            <div className="d-flex gap-2">
              {/* The dashboard only offered Cancel. Reschedule is added, because it is the
                  other thing a patient does with their next appointment. */}
              <button className="btn btn-sm btn-outline-primary"
                aria-label={`Reschedule appointment with ${next.doctorName}`}
                onClick={() => navigate(`/patient/appointments/${next.appointmentId}/reschedule`)}>
                Reschedule
              </button>
              {/* Shows a spinner and is disabled while the cancellation is being sent. */}
              <button className="btn btn-sm btn-outline-danger"
                aria-label={`Cancel appointment with ${next.doctorName}`}
                disabled={cancelling}
                onClick={() => handleCancel(next)}>
                {cancelling && <span className="spinner-border spinner-border-sm me-1" />}
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        // With no upcoming appointment the page used to show nothing here.
        // Now it says so and offers the next step.
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center gap-3">
              <i className="bi bi-calendar-plus fs-2 text-primary" aria-hidden="true" />
              <div>
                <h6 className="fw-bold mb-0">No upcoming appointments</h6>
                <small className="text-muted">Book a visit and it will appear here.</small>
              </div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/patient/book')}>
              Book an appointment
            </button>
          </div>
        </div>
      )}

      {/* Recent appointments */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white fw-semibold border-0 pt-3">Recent Appointments</div>
        <div className="card-body p-0">
          {/* table-responsive lets the table scroll sideways on a phone instead of breaking the page. */}
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr><th>Doctor</th><th>Service</th><th>Date</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  // An icon and a hint about what will appear here, instead of a bare line of text.
                  <tr>
                    <td colSpan={4} className="text-center text-muted py-4">
                      <i className="bi bi-clock-history fs-3 d-block mb-1" aria-hidden="true" />
                      <p className="mb-0">No recent appointments yet.</p>
                      <small>Completed and cancelled visits appear here.</small>
                    </td>
                  </tr>
                ) : recent.map(a => {
                  const start = parseApiDate(a.startAt)
                  return (
                    <tr key={a.appointmentId}>
                      <td className="fw-semibold">{a.doctorName}</td>
                      <td>{a.service}</td>
                      {/* Uses the UTC-aware date, and a dash instead of "Invalid Date". */}
                      <td>{start ? start.toLocaleDateString([], { dateStyle: 'medium' }) : '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* A "Find a Doctor" card, as on the first version of the dashboard in the original Razor project. */}
      <div className="card border-0 shadow-sm border-start border-success border-4">
        <div className="card-body d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div>
            <h6 className="fw-bold mb-0">Looking for a specialist?</h6>
            <small className="text-muted">Browse our network of expert doctors.</small>
          </div>
          <button className="btn btn-success btn-sm" onClick={() => navigate('/patient/find-doctors')}>
            <i className="bi bi-search me-1" aria-hidden="true" />Find a Doctor
          </button>
        </div>
      </div>
    </DashboardLayout>
  )
}