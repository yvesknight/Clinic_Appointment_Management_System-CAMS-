import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { adminService } from '../../services/adminService'

const adminPatientsStyles = `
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
  .search-bar-shell {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 0.35rem 0.45rem;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .search-bar-shell:focus-within {
    border-color: #cbd5e1;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  }
  .search-input-clean {
    border: none !important;
    box-shadow: none !important;
    font-size: 0.875rem;
    color: #0f172a;
    background: transparent;
  }
  .search-input-clean::placeholder {
    color: #94a3b8;
  }
  .patients-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .patients-table td {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .patients-table tbody tr:last-child td {
    border-bottom: none;
  }
  .patients-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .patient-initials {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background-color: #f1f5f9;
    color: #334155;
    font-weight: 600;
    font-size: 0.82rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .btn-icon-delete {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: #94a3b8;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-icon-delete:hover:not(:disabled) {
    background-color: #fef2f2;
    border-color: #fecaca;
    color: #dc2626;
  }
  .btn-icon-delete:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

export default function AdminPatients() {
  const [patients, setPatients]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [search, setSearch]         = useState('')
  const [msg, setMsg]               = useState({ type: '', text: '' })

  function load(overrideSearch = search) {
    setLoading(true)
    adminService
      .getPatients({ search: overrideSearch || undefined })
      .then((r) => setPatients(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(''), []) // eslint-disable-line

  function handleReset() {
    setSearch('')
    load('')
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return
    setDeletingId(id)
    setMsg({ type: '', text: '' })
    try {
      await adminService.deletePatient(id)
      setMsg({ type: 'success', text: 'Patient deleted.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Delete failed.' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <DashboardLayout>
      <style>{adminPatientsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Directory</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Patients
          </h4>
        </div>

        {!loading && (
          <span className="text-muted small">
            {patients.length} {patients.length === 1 ? 'patient' : 'patients'}
          </span>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Integrated Search Bar */}
      <div className="search-bar-shell d-flex align-items-center gap-2 mb-4">
        <i className="bi bi-search text-muted ms-3 small" />
        <input
          type="text"
          className="form-control search-input-clean"
          placeholder="Search patients by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        {search && (
          <button
            type="button"
            className="btn btn-sm btn-link text-muted text-decoration-none px-2"
            onClick={handleReset}
          >
            Clear
          </button>
        )}
        <button
          type="button"
          className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium flex-shrink-0"
          onClick={() => load()}
        >
          Search
        </button>
      </div>

      {/* Patients Table */}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="surface-box overflow-hidden">
          <div className="table-responsive">
            <table className="table patients-table mb-0">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Phone</th>
                  <th>Registered</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-5">
                      <div className="fw-semibold text-dark small mb-1">No patients found</div>
                      <p className="text-muted small mb-3">
                        No patient records match your current search.
                      </p>
                      {search && (
                        <button
                          type="button"
                          className="btn btn-light btn-sm border rounded-3 px-3"
                          onClick={handleReset}
                        >
                          Reset Search
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  patients.map((p) => {
                    const initials =
                      p.fullName
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'PT'

                    const isDeleting = deletingId === p.patientId

                    return (
                      <tr key={p.patientId}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <div className="patient-initials">{initials}</div>
                            <div className="overflow-hidden">
                              <div className="fw-semibold text-dark text-truncate">
                                {p.fullName}
                              </div>
                              <div
                                className="text-muted text-truncate"
                                style={{ fontSize: '0.78rem' }}
                              >
                                {p.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="text-muted small">
                          {p.phoneNumber || '—'}
                        </td>

                        <td className="text-muted small">
                          {new Date(p.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>

                        <td className="text-end">
                          <button
                            type="button"
                            title={`Delete ${p.fullName}`}
                            className="btn-icon-delete"
                            disabled={isDeleting}
                            onClick={() => handleDelete(p.patientId, p.fullName)}
                          >
                            {isDeleting ? (
                              <span
                                className="spinner-border spinner-border-sm text-danger"
                                style={{ width: 14, height: 14 }}
                              />
                            ) : (
                              <i className="bi bi-trash" style={{ fontSize: '0.88rem' }} />
                            )}
                          </button>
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