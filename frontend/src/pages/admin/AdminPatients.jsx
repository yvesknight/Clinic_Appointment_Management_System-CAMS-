import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { adminService } from '../../services/adminService'

export default function AdminPatients() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [msg, setMsg]           = useState({ type: '', text: '' })

  function load() {
    setLoading(true)
    adminService.getPatients({ search: search || undefined })
      .then(r => setPatients(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, []) // eslint-disable-line

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return
    try {
      await adminService.deletePatient(id)
      setMsg({ type: 'success', text: 'Patient deleted.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Delete failed.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Patients</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-9">
              <input className="form-control" placeholder="Search by name or email…"
                value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()} />
            </div>
            <div className="col-md-3">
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
                    <th>Name</th><th>Email</th><th>Phone</th><th>Registered</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {patients.length === 0
                    ? <tr><td colSpan={5} className="text-center text-muted py-4">No patients found.</td></tr>
                    : patients.map(p => (
                        <tr key={p.patientId}>
                          <td className="fw-semibold">{p.fullName}</td>
                          <td>{p.email}</td>
                          <td>{p.phoneNumber ?? '—'}</td>
                          <td>{new Date(p.createdAt).toLocaleDateString()}</td>
                          <td>
                            <button className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(p.patientId, p.fullName)}>
                              <i className="bi bi-trash" />
                            </button>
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
