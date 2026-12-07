import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

const appointmentsStyles = `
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
  .filter-pill {
    border: 1px solid #eef0f4;
    background: #ffffff;
    color: #475569;
    font-size: 0.8rem;
    font-weight: 500;
    padding: 0.35rem 0.9rem;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .filter-pill:hover {
    background: #f8fafc;
    color: #0f172a;
  }
  .filter-pill.active {
    background: #eff6ff;
    border-color: #bfdbfe;
    color: #2563eb;
    font-weight: 600;
  }
  .appt-item {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .appt-item:last-child {
    border-bottom: none;
  }
  .appt-item:hover {
    background-color: #f8fafc;
  }
  .date-badge {
    width: 48px;
    height: 48px;
    border-radius: 11px;
    background-color: #eff6ff;
    color: #2563eb;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .date-badge-muted {
    background-color: #f8fafc;
    color: #64748b;
    border: 1px solid #eef0f4;
  }
  .date-month {
    font-size: 0.62rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    line-height: 1;
  }
  .date-day {
    font-size: 1.15rem;
    font-weight: 700;
    line-height: 1.15;
    margin-top: 2px;
  }
  .btn-minimal-outline {
    background-color: #ffffff;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 500;
    padding: 0.4rem 0.85rem;
    transition: all 0.15s ease;
  }
  .btn-minimal-outline:hover {
    background-color: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
  }
  .btn-minimal-danger {
    background-color: transparent;
    color: #dc2626;
    border: 1px solid #fecaca;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 500;
    padding: 0.4rem 0.85rem;
    transition: all 0.15s ease;
  }
  .btn-minimal-danger:hover {
    background-color: #fef2f2;
    border-color: #dc2626;
  }
`

export default function PatientAppointments() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [filter, setFilter]             = useState('all')
  const [loading, setLoading]           = useState(true)
  const [msg, setMsg]                   = useState({ type: '', text: '' })

  const load = () => {
    patientService
      .getAppointments()
      .then((r) => setAppointments(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleCancel(id) {
    if (!window.confirm('Cancel this appointment?')) return
    try {
      await patientService.cancelAppointment(id)
      setMsg({ type: 'success', text: 'Appointment cancelled.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Cancel failed.' })
    }
  }

  const activeAppointments = appointments.filter(
    (a) => a.status === 'Approved' || a.status === 'Pending'
  )
  const pastAppointments = appointments.filter(
    (a) => a.status !== 'Approved' && a.status !== 'Pending'
  )

  const showUpcoming = (filter === 'all' || filter === 'upcoming') && activeAppointments.length > 0
  const showPast     = (filter === 'all' || filter === 'past') && pastAppointments.length > 0

  return (
    <DashboardLayout>
      <style>{appointmentsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Schedule</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            My Appointments
          </h4>
        </div>

        <button
          type="button"
          className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium d-flex align-items-center gap-2"
          onClick={() => navigate('/patient/book')}
        >
          <i className="bi bi-plus-lg" />
          <span>Book New</span>
        </button>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Filter Pills */}
      {!loading && appointments.length > 0 && (
        <div className="d-flex align-items-center flex-wrap gap-2 mb-4">
          <button
            type="button"
            className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({appointments.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filter === 'upcoming' ? 'active' : ''}`}
            onClick={() => setFilter('upcoming')}
          >
            Upcoming ({activeAppointments.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filter === 'past' ? 'active' : ''}`}
            onClick={() => setFilter('past')}
          >
            Past ({pastAppointments.length})
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : appointments.length === 0 ? (
        /* Empty State */
        <div className="surface-box text-center py-5 px-3">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-muted mb-3"
            style={{ width: 48, height: 48 }}
          >
            <i className="bi bi-calendar-x fs-5" />
          </div>
          <h6 className="fw-semibold text-dark mb-1">No appointments yet</h6>
          <p className="text-muted small mb-3">
            Book your first appointment with a specialist to get started.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm px-3 py-2 rounded-3 fw-medium"
            onClick={() => navigate('/patient/book')}
          >
            Book Appointment
          </button>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* Upcoming Section */}
          {showUpcoming && (
            <section>
              <div className="micro-label mb-2">Upcoming</div>
              <div className="surface-box overflow-hidden">
                {activeAppointments.map((a) => {
                  const dateObj = new Date(a.startAt)
                  return (
                    <div
                      key={a.appointmentId}
                      className="appt-item d-flex align-items-center justify-content-between flex-wrap gap-3"
                    >
                      {/* Date + Doctor Info */}
                      <div className="d-flex align-items-center gap-3 flex-grow-1" style={{ minWidth: 220 }}>
                        <div className="date-badge">
                          <span className="date-month">
                            {dateObj.toLocaleDateString([], { month: 'short' })}
                          </span>
                          <span className="date-day">{dateObj.getDate()}</span>
                        </div>

                        <div className="overflow-hidden">
                          <div className="fw-semibold text-dark small text-truncate">
                            {a.doctorName}
                          </div>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.82rem' }}>
                            {a.service}
                          </div>
                        </div>
                      </div>

                      {/* Time + Status */}
                      <div className="d-flex align-items-center gap-3">
                        <span className="text-muted small">
                          <i className="bi bi-clock me-1" />
                          {dateObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <StatusBadge status={a.status} />
                      </div>

                      {/* Actions */}
                      <div className="d-flex align-items-center gap-2 ms-auto ms-md-0">
                        <button
                          type="button"
                          className="btn-minimal-outline"
                          onClick={() =>
                            navigate(`/patient/appointments/${a.appointmentId}/reschedule`)
                          }
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="btn-minimal-danger"
                          onClick={() => handleCancel(a.appointmentId)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Past Section (Unified Row List matching Upcoming) */}
          {showPast && (
            <section>
              <div className="micro-label mb-2">Past</div>
              <div className="surface-box overflow-hidden">
                {pastAppointments.map((a) => {
                  const dateObj = new Date(a.startAt)
                  return (
                    <div
                      key={a.appointmentId}
                      className="appt-item d-flex align-items-center justify-content-between flex-wrap gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 flex-grow-1" style={{ minWidth: 220 }}>
                        <div className="date-badge date-badge-muted">
                          <span className="date-month">
                            {dateObj.toLocaleDateString([], { month: 'short' })}
                          </span>
                          <span className="date-day">{dateObj.getDate()}</span>
                        </div>

                        <div className="overflow-hidden">
                          <div className="fw-semibold text-dark small text-truncate">
                            {a.doctorName}
                          </div>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.82rem' }}>
                            {a.service}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-3">
                        <span className="text-muted small">
                          {dateObj.toLocaleDateString([], {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          ·{' '}
                          {dateObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <StatusBadge status={a.status} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Filtered Empty State */}
          {!showUpcoming && !showPast && (
            <div className="surface-box text-center py-4 text-muted small">
              No {filter} appointments found.
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  )
}