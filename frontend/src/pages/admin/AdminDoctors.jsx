import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { adminService } from '../../services/adminService'

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [status, setStatus]   = useState('')
  const [msg, setMsg]         = useState({ type: '', text: '' })

  function load() {
    setLoading(true)
    adminService.getDoctors({ search: search || undefined, approvalStatus: status || undefined })
      .then(r => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, []) // eslint-disable-line

  async function handleRequestApproval(id) {
    try {
      await adminService.requestApproval(id)
      setMsg({ type: 'success', text: 'Approval request sent to SuperAdmin.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Request failed.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Doctors</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-6">
              <input className="form-control" placeholder="Search by name or email…"
                value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()} />
            </div>
            <div className="col-md-4">
              <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                <option value="">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Active">Active</option>
              </select>
            </div>
            <div className="col-md-2">
              <button className="btn btn-primary w-100" onClick={load}>Search</button>
            </div>
          </div>
        </div>
      </div>

      {loading
        ? <LoadingSpinner />
        : <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th><th>Email</th><th>Specialization</th>
                    <th>Status</th><th>Registered</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.length === 0
                    ? <tr><td colSpan={6} className="text-center text-muted py-4">No doctors found.</td></tr>
                    : doctors.map(d => (
                        <tr key={d.doctorId}>
                          <td className="fw-semibold">{d.fullName}</td>
                          <td>{d.email}</td>
                          <td>{d.specializationName ?? '—'}</td>
                          <td><StatusBadge status={d.approvalStatus} /></td>
                          <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                          <td>
                            {d.approvalStatus === 'Pending' && !d.approvalRequestSentAt && (
                              <button className="btn btn-sm btn-outline-primary"
                                onClick={() => handleRequestApproval(d.doctorId)}>
                                Send for Approval
                              </button>
                            )}
                            {d.approvalRequestSentAt && d.approvalStatus === 'Pending' && (
                              <span className="badge bg-info">Sent to SuperAdmin</span>
                            )}
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>
      }
    </DashboardLayout>
  )
}
