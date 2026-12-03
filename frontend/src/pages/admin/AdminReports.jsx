import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatCard from '../../components/shared/StatCard'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { adminService } from '../../services/adminService'

function toDateInput(d) {
  return d.toISOString().split('T')[0]
}

export default function AdminReports() {
  const today    = new Date()
  const monthAgo = new Date(today); monthAgo.setDate(today.getDate() - 30)

  const [from, setFrom]       = useState(toDateInput(monthAgo))
  const [to, setTo]           = useState(toDateInput(today))
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(false)

  function load() {
    setLoading(true)
    adminService.getReports({ from, to })
      .then(r => setData(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, []) // eslint-disable-line

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Reports</h4>

      {/* Date range filter */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-4">
              <label className="form-label fw-semibold">From</label>
              <input type="date" className="form-control" value={from} onChange={e => setFrom(e.target.value)} />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-semibold">To</label>
              <input type="date" className="form-control" value={to} onChange={e => setTo(e.target.value)} />
            </div>
            <div className="col-md-4">
              <button className="btn btn-primary w-100" onClick={load}>Generate Report</button>
            </div>
          </div>
        </div>
      </div>

      {loading && <LoadingSpinner />}

      {!loading && data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <StatCard title="Total Appointments"     value={data.totalAppointments}     icon="bi-calendar3"             color="primary" />
            </div>
            <div className="col-md-4">
              <StatCard title="Completed Appointments" value={data.completedAppointments} icon="bi-check-circle-fill"     color="success" />
            </div>
            <div className="col-md-4">
              <StatCard title="Cancelled Appointments" value={data.cancelledAppointments} icon="bi-x-circle-fill"         color="danger"  />
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">
              Appointments by Specialization
            </div>
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr><th>Specialization</th><th>Appointments</th></tr>
                </thead>
                <tbody>
                  {data.bySpecialization.length === 0
                    ? <tr><td colSpan={2} className="text-center text-muted py-4">No data.</td></tr>
                    : data.bySpecialization.map(s => (
                        <tr key={s.specializationName}>
                          <td>{s.specializationName}</td>
                          <td><span className="badge bg-primary">{s.appointmentCount}</span></td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  )
}
