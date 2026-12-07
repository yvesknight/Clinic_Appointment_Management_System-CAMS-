import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'

const historyStyles = `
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
  .history-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .history-table td {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .history-table tbody tr:last-child td {
    border-bottom: none;
  }
  .history-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .doc-initials {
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
  .spec-chip {
    display: inline-block;
    font-size: 0.76rem;
    font-weight: 500;
    color: #475569;
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    padding: 0.2rem 0.6rem;
    border-radius: 6px;
  }
`

export default function PatientHistory() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery]     = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    patientService
      .getAppointmentHistory()
      .then((r) => setHistory(r.data))
      .finally(() => setLoading(false))
  }, [])

  const statuses = ['All', ...Array.from(new Set(history.map((h) => h.status).filter(Boolean)))]

  const filtered = history.filter((a) => {
    const matchesStatus = statusFilter === 'All' || a.status === statusFilter
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q ||
      a.doctorName?.toLowerCase().includes(q) ||
      a.specialization?.toLowerCase().includes(q) ||
      a.service?.toLowerCase().includes(q)
    return matchesStatus && matchesQuery
  })

  return (
    <DashboardLayout>
      <style>{historyStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Medical Records</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Appointment History
          </h4>
        </div>

        {!loading && history.length > 0 && (
          <span className="text-muted small">
            Showing {filtered.length} of {history.length} past{' '}
            {history.length === 1 ? 'visit' : 'visits'}
          </span>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : history.length === 0 ? (
        /* Empty State */
        <div className="surface-box text-center py-5 px-3">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-muted mb-3"
            style={{ width: 48, height: 48 }}
          >
            <i className="bi bi-clock-history fs-5" />
          </div>
          <h6 className="fw-semibold text-dark mb-1">No appointment history yet</h6>
          <p className="text-muted small mb-3">
            Your completed and past consultations will appear here.
          </p>
          <Link
            to="/patient/find-doctors"
            className="btn btn-primary btn-sm px-3 py-2 rounded-3 fw-medium"
          >
            Find a Doctor
          </Link>
        </div>
      ) : (
        <>
          {/* Search & Status Filter Toolbar */}
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
            <div className="d-flex align-items-center flex-wrap gap-2">
              {statuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="search-shell d-flex align-items-center gap-2" style={{ minWidth: 250 }}>
              <i className="bi bi-search text-muted small" />
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Filter by doctor, specialty, service…"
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

          {/* Clean History Table */}
          <div className="surface-box overflow-hidden">
            <div className="table-responsive">
              <table className="table history-table mb-0">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Service</th>
                    <th>Date & Time</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-muted py-5">
                        No records match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((a) => {
                      const initials =
                        a.doctorName
                          ?.replace(/^Dr\.\s*/i, '')
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase() || 'DR'

                      const dateObj = new Date(a.startAt)

                      return (
                        <tr key={a.appointmentId}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="doc-initials">{initials}</div>
                              <span className="fw-semibold text-dark">{a.doctorName}</span>
                            </div>
                          </td>
                          <td>
                            <span className="spec-chip">{a.specialization || 'General'}</span>
                          </td>
                          <td className="text-muted">{a.service}</td>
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
                          <td className="text-end">
                            <StatusBadge status={a.status} />
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}