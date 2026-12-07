import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { adminService } from '../../services/adminService'

const statusFilters = [
  { label: 'All Doctors', value: '' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Active', value: 'Active' },
]

const adminDoctorsStyles = `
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
  .doctors-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .doctors-table td {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .doctors-table tbody tr:last-child td {
    border-bottom: none;
  }
  .doctors-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .doc-initials {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 0.82rem;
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
  .btn-soft-approve {
    background-color: #eff6ff;
    color: #2563eb;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.38rem 0.8rem;
    transition: all 0.15s ease;
  }
  .btn-soft-approve:hover:not(:disabled) {
    background-color: #2563eb;
    border-color: #2563eb;
    color: #ffffff;
  }
  .btn-soft-approve:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
  .sent-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.75rem;
    font-weight: 500;
    color: #0284c7;
    background-color: #f0f9ff;
    border: 1px solid #bae6fd;
    padding: 0.25rem 0.65rem;
    border-radius: 999px;
  }
`

export default function AdminDoctors() {
  const [doctors, setDoctors]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [sendingId, setSendingId] = useState(null)
  const [search, setSearch]       = useState('')
  const [status, setStatus]       = useState('')
  const [msg, setMsg]             = useState({ type: '', text: '' })

  function load(overrideSearch = search, overrideStatus = status) {
    setLoading(true)
    adminService
      .getDoctors({
        search: overrideSearch || undefined,
        approvalStatus: overrideStatus || undefined,
      })
      .then((r) => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => load('', ''), []) // eslint-disable-line

  function handleStatusChange(newStatus) {
    setStatus(newStatus)
    load(search, newStatus)
  }

  function handleReset() {
    setSearch('')
    setStatus('')
    load('', '')
  }

  async function handleRequestApproval(id) {
    setSendingId(id)
    setMsg({ type: '', text: '' })
    try {
      await adminService.requestApproval(id)
      setMsg({ type: 'success', text: 'Approval request sent to SuperAdmin.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Request failed.' })
    } finally {
      setSendingId(null)
    }
  }

  return (
    <DashboardLayout>
      <style>{adminDoctorsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Practitioner Management</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Doctors
          </h4>
        </div>

        {!loading && (
          <span className="text-muted small">
            {doctors.length} {doctors.length === 1 ? 'doctor' : 'doctors'}
          </span>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Filter Pills + Search Toolbar */}
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-3">
        <div className="d-flex align-items-center flex-wrap gap-2">
          {statusFilters.map((f) => (
            <button
              key={f.label}
              type="button"
              className={`filter-pill ${status === f.value ? 'active' : ''}`}
              onClick={() => handleStatusChange(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="d-flex align-items-center gap-2">
          <div className="search-shell d-flex align-items-center gap-2" style={{ minWidth: 250 }}>
            <i className="bi bi-search text-muted small" />
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
            />
            {search && (
              <button
                type="button"
                className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                onClick={() => {
                  setSearch('')
                  load('', status)
                }}
              >
                <i className="bi bi-x" />
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium"
            onClick={() => load()}
          >
            Search
          </button>
        </div>
      </div>

      {/* Doctors Table */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="surface-box overflow-hidden">
          <div className="table-responsive">
            <table className="table doctors-table mb-0">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th className="text-end">Approval</th>
                </tr>
              </thead>
              <tbody>
                {doctors.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5">
                      <div className="fw-semibold text-dark small mb-1">No doctors found</div>
                      <p className="text-muted small mb-3">
                        No practitioners match your current search or status filter.
                      </p>
                      {(search || status) && (
                        <button
                          type="button"
                          className="btn btn-light btn-sm border rounded-3 px-3"
                          onClick={handleReset}
                        >
                          Reset Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  doctors.map((d) => {
                    const initials =
                      d.fullName
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'DR'

                    const isSending = sendingId === d.doctorId

                    return (
                      <tr key={d.doctorId}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <div className="doc-initials">{initials}</div>
                            <div className="overflow-hidden">
                              <div className="fw-semibold text-dark text-truncate">
                                Dr. {d.fullName}
                              </div>
                              <div
                                className="text-muted text-truncate"
                                style={{ fontSize: '0.78rem' }}
                              >
                                {d.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td>
                          {d.specializationName ? (
                            <span className="spec-chip">{d.specializationName}</span>
                          ) : (
                            <span className="text-muted small">—</span>
                          )}
                        </td>

                        <td>
                          <StatusBadge status={d.approvalStatus} />
                        </td>

                        <td className="text-muted small">
                          {new Date(d.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>

                        <td className="text-end">
                          {d.approvalStatus === 'Pending' && !d.approvalRequestSentAt && (
                            <button
                              type="button"
                              className="btn-soft-approve"
                              disabled={isSending}
                              onClick={() => handleRequestApproval(d.doctorId)}
                            >
                              {isSending && (
                                <span className="spinner-border spinner-border-sm me-1" />
                              )}
                              Send for Approval
                            </button>
                          )}

                          {d.approvalRequestSentAt && d.approvalStatus === 'Pending' && (
                            <span className="sent-badge">
                              <i className="bi bi-check2" />
                              Sent to SuperAdmin
                            </span>
                          )}

                          {d.approvalStatus === 'Active' && (
                            <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                              Verified
                            </span>
                          )}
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