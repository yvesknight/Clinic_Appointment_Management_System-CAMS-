import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import DoctorDetailsCard from '../../components/shared/DoctorDetailsCard'
import { superAdminService } from '../../services/superAdminService'

const superAdminStyles = `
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
  .queue-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .queue-table td {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .queue-table tbody tr:last-child td {
    border-bottom: none;
  }
  .queue-table tbody tr:hover {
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
  .btn-view-details {
    background-color: #f8fafc;
    color: #334155;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.35rem 0.75rem;
    transition: all 0.15s ease;
  }
  .btn-view-details:hover {
    background-color: #f1f5f9;
    border-color: #cbd5e1;
    color: #0f172a;
  }
  .btn-soft-approve {
    background-color: #f0fdf4;
    color: #16a34a;
    border: 1px solid #bbf7d0;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.38rem 0.8rem;
    transition: all 0.15s ease;
  }
  .btn-soft-approve:hover:not(:disabled) {
    background-color: #16a34a;
    border-color: #16a34a;
    color: #ffffff;
  }
  .btn-soft-decline {
    background-color: transparent;
    color: #dc2626;
    border: 1px solid #fecaca;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.38rem 0.8rem;
    transition: all 0.15s ease;
  }
  .btn-soft-decline:hover:not(:disabled) {
    background-color: #fef2f2;
    border-color: #dc2626;
  }
  .btn-soft-approve:disabled,
  .btn-soft-decline:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`

export default function SuperAdminDoctors() {
  const [doctors, setDoctors]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [busyId, setBusyId]       = useState(null)
  const [query, setQuery]         = useState('')
  const [msg, setMsg]             = useState({ type: '', text: '' })
  const [viewing, setViewing]     = useState(null)

  const load = () => {
    setLoading(true)
    superAdminService
      .getPendingDoctors()
      .then((r) => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleApprove(id, name) {
    setBusyId(id)
    setMsg({ type: '', text: '' })
    try {
      await superAdminService.approveDoctor(id)
      setMsg({ type: 'success', text: `Dr. ${name} has been approved.` })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Approval failed.' })
    } finally {
      setBusyId(null)
    }
  }

  async function handleDecline(id, name) {
    if (!window.confirm(`Decline Dr. ${name}'s registration?`)) return
    setBusyId(id)
    setMsg({ type: '', text: '' })
    try {
      await superAdminService.declineDoctor(id)
      setMsg({ type: 'success', text: `Dr. ${name}'s registration has been declined.` })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Decline failed.' })
    } finally {
      setBusyId(null)
    }
  }

  const filtered = doctors.filter((d) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      d.fullName?.toLowerCase().includes(q) ||
      d.email?.toLowerCase().includes(q) ||
      d.specializationName?.toLowerCase().includes(q)
    )
  })

  return (
    <DashboardLayout>
      <style>{superAdminStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Verification & Governance</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Doctor Approval Queue
          </h4>
        </div>

        {!loading && (
          <div className="d-flex align-items-center gap-3">
            <span className="text-muted small">
              {doctors.length} {doctors.length === 1 ? 'request' : 'requests'} awaiting review
            </span>

            {doctors.length > 0 && (
              <div className="search-shell d-flex align-items-center gap-2" style={{ minWidth: 230 }}>
                <i className="bi bi-search text-muted small" />
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Filter applicants…"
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
            )}
          </div>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {loading ? (
        <LoadingSpinner />
      ) : doctors.length === 0 ? (
        /* Empty State */
        <div className="surface-box text-center py-5 px-3">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-success mb-3"
            style={{ width: 48, height: 48 }}
          >
            <i className="bi bi-shield-check fs-5" />
          </div>
          <h6 className="fw-semibold text-dark mb-1">Approval queue is clear</h6>
          <p className="text-muted small mb-0">
            All doctor registrations have been reviewed. New requests will appear here.
          </p>
        </div>
      ) : (
        <div className="surface-box overflow-hidden">
          <div className="table-responsive">
            <table className="table queue-table mb-0">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Credentials</th>
                  <th>Request Sent</th>
                  <th>Registered</th>
                  <th className="text-end">Decision</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-5">
                      No pending doctors match your search.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => {
                    const initials =
                      d.fullName
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'DR'

                    const isBusy = busyId === d.doctorId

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
                          <button
                            type="button"
                            className="btn-view-details d-inline-flex align-items-center gap-1"
                            onClick={() => setViewing(d)}
                          >
                            <i className="bi bi-file-earmark-person text-muted" />
                            <span>Inspect</span>
                          </button>
                        </td>

                        <td className="text-muted small">
                          {d.approvalRequestSentAt
                            ? new Date(d.approvalRequestSentAt).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '—'}
                        </td>

                        <td className="text-muted small">
                          {new Date(d.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>

                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex align-items-center gap-2">
                            <button
                              type="button"
                              className="btn-soft-approve d-inline-flex align-items-center gap-1"
                              disabled={isBusy}
                              onClick={() => handleApprove(d.doctorId, d.fullName)}
                            >
                              <i className="bi bi-check-lg" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              className="btn-soft-decline d-inline-flex align-items-center gap-1"
                              disabled={isBusy}
                              onClick={() => handleDecline(d.doctorId, d.fullName)}
                            >
                              <i className="bi bi-x-lg" />
                              <span>Decline</span>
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

      <DoctorDetailsCard doctor={viewing} onClose={() => setViewing(null)} />
    </DashboardLayout>
  )
}