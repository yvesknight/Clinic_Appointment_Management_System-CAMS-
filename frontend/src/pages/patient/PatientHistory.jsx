import { useEffect, useState } from 'react'
// useNavigate is needed for the new "My Appointments", "Book again" and "Book an appointment" buttons.
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'

// ─── helpers ─────────────────────────────────────────────────────────────────

// The database stores times in UTC, but the API usually sends them without a "Z"
// (for example "2026-12-08T13:00:00"). The browser then reads them as LOCAL time,
// so a patient in Kigali would see 13:00 instead of 15:00.
// With this set to true, a time without "Z" or an offset is treated as UTC.
// It is the same switch as in PatientAppointments.jsx and PatientDashboard.jsx;
// keep them in step. If a booking already shows the right time, set it to false.
const API_TIMES_ARE_UTC = true

// Turns the API's date text into a Date, or null when it is missing or invalid.
function parseApiDate(value) {
  if (!value) return null
  const text = String(value)
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(text)
  const date = new Date(API_TIMES_ARE_UTC && !hasZone ? `${text}Z` : text)
  return Number.isNaN(date.getTime()) ? null : date
}

// How many rows are shown at first, and how many more each click on "Show more" adds.
// A long history no longer produces one very long table.
const PAGE_SIZE = 10

// The order of the status filter buttons. Any other status the API sends goes at the end.
const STATUS_ORDER = ['Completed', 'Cancelled', 'NoShow']

// "NoShow" is the value stored in the database; patients should read "No show".
function statusLabel(status) {
  return status === 'NoShow' ? 'No show' : status
}

export default function PatientHistory() {
  const navigate = useNavigate()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  // Message shown when the history could not be loaded.
  const [loadError, setLoadError] = useState('')
  // '' means "All"; otherwise one status such as 'Completed'.
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Without error handling, a failed request left the list empty and the page said
  // "No appointment history", which hides the real problem. A failure now shows its
  // own message with a retry button.
  function load() {
    setLoading(true)
    setLoadError('')
    return patientService
      .getAppointmentHistory()
      .then(r => {
        // If the answer is not a list, say so instead of crashing on .map().
        if (!Array.isArray(r.data)) {
          setLoadError('The server sent an answer this page cannot read. Please tell your developer team.')
          return
        }
        // Newest first. The order of the API's answer is not guaranteed.
        const sorted = [...r.data].sort(
          (a, b) => (parseApiDate(b.startAt) ?? 0) - (parseApiDate(a.startAt) ?? 0)
        )
        setHistory(sorted)
      })
      .catch(err => {
        // The status number (401, 500, ...) helps whoever has to fix it.
        setLoadError(
          err.response
            ? `Your history could not be loaded (error ${err.response.status}).`
            : 'Could not reach the server. Check your connection and try again.'
        )
      })
      .finally(() => setLoading(false))
  }

  // Calls load inside a function, which is the usual pattern and keeps working
  // if load ever returns a value (React expects an effect to return nothing or a cleanup).
  useEffect(() => { load() }, []) // eslint-disable-line

  // Changing a filter starts again from the first page of results.
  function chooseStatus(status) {
    setStatusFilter(status)
    setVisibleCount(PAGE_SIZE)
  }
  function changeSearch(value) {
    setSearch(value)
    setVisibleCount(PAGE_SIZE)
  }
  function clearFilters() {
    setStatusFilter('')
    setSearch('')
    setVisibleCount(PAGE_SIZE)
  }

  // ─── worked out from the data, once per render ───
  // The statuses that actually occur, in a friendly order, for the filter buttons.
  const statuses = [...new Set(history.map(a => a.status))].sort((a, b) => {
    const rank = s => (STATUS_ORDER.indexOf(s) === -1 ? 99 : STATUS_ORDER.indexOf(s))
    return rank(a) - rank(b)
  })
  const query = search.trim().toLowerCase()
  const hasFilters = statusFilter !== '' || query !== ''
  const filtered = history.filter(a =>
    (!statusFilter || a.status === statusFilter) &&
    (!query || `${a.doctorName} ${a.service} ${a.specialization ?? ''}`.toLowerCase().includes(query))
  )
  const visible = filtered.slice(0, visibleCount)
  // The "Book again" column appears only when the API sends the doctor's id.
  // 'doctorId' is my guess at the field name; check the response in the Network tab (F12).
  const canRebook = history.some(a => a.doctorId)
  const columns = canRebook ? 6 : 5

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="fw-bold mb-0">Appointment History</h4>
        {/* A way back to the upcoming appointments. */}
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate('/patient/appointments')}>
          <i className="bi bi-calendar-check me-1" aria-hidden="true" />My Appointments
        </button>
      </div>

      {/* Error message with a retry button. The table is hidden while it shows. */}
      {loadError && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{loadError}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={load}>Try again</button>
        </div>
      )}

      {loading ? <LoadingSpinner /> : !loadError && (
        <>
          {/* Filters appear only when there is a history to filter. */}
          {history.length > 0 && (
            <div className="d-flex flex-wrap align-items-center gap-3 mb-3">
              {/* Status buttons with a count each ("Completed (3)"). Skipped when there is only
                  one status, because filtering would change nothing. */}
              {statuses.length > 1 && (
                <div className="d-flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                  <button type="button"
                    className={`btn btn-sm rounded-pill ${statusFilter === '' ? 'btn-primary' : 'btn-outline-secondary'}`}
                    aria-pressed={statusFilter === ''}
                    onClick={() => chooseStatus('')}>
                    All ({history.length})
                  </button>
                  {statuses.map(s => (
                    <button key={s} type="button"
                      className={`btn btn-sm rounded-pill ${statusFilter === s ? 'btn-primary' : 'btn-outline-secondary'}`}
                      aria-pressed={statusFilter === s}
                      onClick={() => chooseStatus(s)}>
                      {statusLabel(s)} ({history.filter(a => a.status === s).length})
                    </button>
                  ))}
                </div>
              )}

              {/* Search by doctor, specialization or service. */}
              <div className="input-group ms-auto" style={{ maxWidth: 280 }}>
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted" aria-hidden="true" />
                </span>
                <input className="form-control" placeholder="Search history…"
                  aria-label="Search appointment history"
                  value={search} onChange={e => changeSearch(e.target.value)} />
              </div>
            </div>
          )}

          {/* How many rows are shown out of how many match. aria-live lets screen readers announce changes. */}
          {filtered.length > 0 && (
            <p className="text-muted small mb-2" aria-live="polite">
              Showing {visible.length} of {filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'}
            </p>
          )}

          <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
              {/* table-responsive lets the table scroll sideways on a phone instead of breaking the page. */}
              <div className="table-responsive">
                {/* align-middle centres the content vertically, because the date cell now has two lines. */}
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Doctor</th><th>Specialization</th><th>Service</th><th>Date</th><th>Status</th>
                      {canRebook && <th></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {history.length === 0 ? (
                      // No history at all: an icon, an explanation, and a way forward.
                      <tr>
                        <td colSpan={columns} className="text-center text-muted py-5">
                          <i className="bi bi-clock-history fs-1 d-block mb-2" aria-hidden="true" />
                          <p className="mb-1">No appointment history yet.</p>
                          <p className="small mb-3">Completed and cancelled appointments will appear here.</p>
                          <button className="btn btn-primary btn-sm" onClick={() => navigate('/patient/book')}>
                            Book an appointment
                          </button>
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      // There is a history, but the filters hide all of it.
                      <tr>
                        <td colSpan={columns} className="text-center text-muted py-5">
                          <i className="bi bi-funnel fs-1 d-block mb-2" aria-hidden="true" />
                          <p className="mb-2">No appointments match your filters.</p>
                          {hasFilters && (
                            <button className="btn btn-outline-primary btn-sm" onClick={clearFilters}>
                              Clear filters
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : visible.map(a => {
                      const start = parseApiDate(a.startAt)
                      return (
                        <tr key={a.appointmentId}>
                          <td className="fw-semibold">{a.doctorName}</td>
                          {/* A dash when the doctor has no specialization set. */}
                          <td>{a.specialization || '—'}</td>
                          <td>{a.service}</td>
                          {/* The date, with the time underneath (the table used to show only the date).
                              Uses the UTC-aware date, and a dash instead of "Invalid Date". */}
                          <td>
                            {start ? (
                              <>
                                <div>{start.toLocaleDateString([], { dateStyle: 'medium' })}</div>
                                <small className="text-muted">{start.toLocaleTimeString([], { timeStyle: 'short' })}</small>
                              </>
                            ) : '—'}
                          </td>
                          <td><StatusBadge status={a.status} /></td>
                          {/* Opens the booking form with the same doctor already chosen. */}
                          {canRebook && (
                            <td className="text-end text-nowrap">
                              {a.doctorId && (
                                <button className="btn btn-sm btn-outline-primary"
                                  aria-label={`Book again with ${a.doctorName}`}
                                  onClick={() => navigate(`/patient/book?doctorId=${a.doctorId}`)}>
                                  Book again
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Shows the next ten rows, and how many are left. */}
              {filtered.length > visibleCount && (
                <div className="text-center border-top py-3">
                  <button className="btn btn-outline-secondary btn-sm"
                    onClick={() => setVisibleCount(c => c + PAGE_SIZE)}>
                    Show more ({filtered.length - visibleCount} left)
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}