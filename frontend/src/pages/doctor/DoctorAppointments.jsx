import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

const filters = ['All', 'Today', 'This Week', 'Pending', 'Completed']

const doctorAppointmentsStyles = `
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
  .search-shell {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    padding: 0.25rem 0.75rem;
    transition: border-color 0.15s ease;
  }
  .search-shell:focus-within {
    border-color: #cbd5e1;
  }
  .search-shell input {
    border: none !important;
    box-shadow: none !important;
    font-size: 0.875rem;
    background: transparent;
  }
  .appt-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .appt-table td {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .appt-table tbody tr:last-child td {
    border-bottom: none;
  }
  .appt-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .patient-initials {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background-color: #f1f5f9;
    color: #334155;
    font-weight: 600;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .btn-icon-view {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    background: #ffffff;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-icon-view:hover {
    background: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
  }
  .btn-soft-approve {
    background-color: #eff6ff;
    color: #2563eb;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.35rem 0.75rem;
    transition: all 0.15s ease;
  }
  .btn-soft-approve:hover:not(:disabled) {
    background-color: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
  }
  .btn-soft-complete {
    background-color: #f0fdf4;
    color: #16a34a;
    border: 1px solid #bbf7d0;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.35rem 0.75rem;
    transition: all 0.15s ease;
  }
  .btn-soft-complete:hover:not(:disabled) {
    background-color: #16a34a;
    border-color: #16a34a;
    color: #ffffff;
  }
  .btn-soft-cancel {
    background-color: transparent;
    color: #dc2626;
    border: 1px solid #fecaca;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.35rem 0.75rem;
    transition: all 0.15s ease;
  }
  .btn-soft-cancel:hover:not(:disabled) {
    background-color: #fef2f2;
    border-color: #dc2626;
  }
`

export default function DoctorAppointments() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [filter, setFilter]             = useState('All')
  const [query, setQuery]               = useState('')
  const [loading, setLoading]           = useState(true)
  const [updatingId, setUpdatingId]     = useState(null)
  const [msg, setMsg]                   = useState({ type: '', text: '' })

  function load(f) {
    setLoading(true)
    doctorService
      .getAppointments(f)
      .then((r) => setAppointments(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(filter), [filter])

  async function updateStatus(id, status) {
    if (status === 'Cancelled' && !window.confirm('Cancel this appointment?')) return
    setUpdatingId(id)
    setMsg({ type: '', text: '' })
    try {
      await doctorService.updateAppointmentStatus(id, status)
      setMsg({ type: 'success', text: `Appointment marked as ${status.toLowerCase()}.` })
      load(filter)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setUpdatingId(null)
    }
  }

  const filtered = appointments.filter((a) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      a.patientName?.toLowerCase().includes(q) ||
      a.serviceName?.toLowerCase().includes(q)
    )
  })

  return (
    <DashboardLayout>
      <style>{doctorAppointmentsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Consultations</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            My Appointments
          </h4>
        </div>

        {!loading && (
          <span className="text-muted small">
            {filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'}
          </span>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Filter Pills + Quick Search Toolbar */}
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
        <div className="d-flex align-items-center flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              className={`filter-pill ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="search-shell d-flex align-items-center gap-2" style={{ minWidth: 240 }}>
          <i className="bi bi-search text-muted small" />
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Search patient or service…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
              onClick={() => setQuery('')}
            >
              <i className="bi bi-x" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="surface-box overflow-hidden">
          <div className="table-responsive">
            <table className="table appt-table mb-0">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Service</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-5">
                      No appointments found for this view.
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => {
                    const initials =
                      a.patientName
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'PT'

                    const dateObj = new Date(a.startAt)
                    const isBusy = updatingId === a.appointmentId

                    return (
                      <tr key={a.appointmentId}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="patient-initials">{initials}</div>
                            <span className="fw-semibold text-dark">{a.patientName}</span>
                          </div>
                        </td>

                        <td className="text-muted">{a.serviceName}</td>

                        <td>
                          <div className="text-dark fw-medium small">
                            {dateObj.toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {dateObj.toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>

                        <td>
                          <StatusBadge status={a.status} />
                        </td>

                        <td>
                          <div className="d-flex align-items-center justify-content-end gap-2">
                            {a.status === 'Pending' && (
                              <button
                                type="button"
                                className="btn-soft-approve"
                                disabled={isBusy}
                                onClick={() => updateStatus(a.appointmentId, 'Approved')}
                              >
                                Approve
                              </button>
                            )}

                            {a.status === 'Approved' && (
                              <button
                                type="button"
                                className="btn-soft-complete"
                                disabled={isBusy}
                                onClick={() => updateStatus(a.appointmentId, 'Completed')}
                              >
                                Complete
                              </button>
                            )}

                            {(a.status === 'Approved' || a.status === 'Pending') && (
                              <button
                                type="button"
                                className="btn-soft-cancel"
                                disabled={isBusy}
                                onClick={() => updateStatus(a.appointmentId, 'Cancelled')}
                              >
                                Cancel
                              </button>
                            )}

                            <button
                              type="button"
                              title="View Details"
                              className="btn-icon-view"
                              onClick={() =>
                                navigate(`/doctor/appointments/${a.appointmentId}`)
                              }
                            >
                              <i className="bi bi-chevron-right" style={{ fontSize: '0.8rem' }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}