import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatCard from '../../components/shared/StatCard'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

export default function PatientDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const load = () => {
    patientService.getDashboard().then(r => setData(r.data)).finally(() => setLoading(false))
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

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="mb-4">
        <h4 className="fw-bold mb-0">Welcome, {data.fullName}</h4>
        <small className="text-muted">{new Date().toDateString()}</small>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-3 mb-4">
        <div className="col-md-4"><StatCard title="Upcoming"  value={data.upcomingCount}  icon="bi-calendar-check" color="primary" /></div>
        <div className="col-md-4"><StatCard title="Completed" value={data.completedCount} icon="bi-check-circle"   color="success" /></div>
        <div className="col-md-4"><StatCard title="Cancelled" value={data.cancelledCount} icon="bi-x-circle"       color="danger"  /></div>
      </div>

      {/* Next appointment */}
      {data.next && (
        <div className="card border-0 shadow-sm mb-4 border-start border-primary border-4">
          <div className="card-body d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div>
              <p className="text-muted small mb-1">Next Appointment</p>
              <h6 className="fw-bold mb-0">{data.next.doctorName}</h6>
              <small className="text-muted">{data.next.specialization} · {data.next.service}</small>
            </div>
            <div className="text-end">
              <div className="fw-semibold">{new Date(data.next.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</div>
              <StatusBadge status={data.next.status} />
            </div>
            <button className="btn btn-sm btn-outline-danger"
              onClick={() => handleCancel(data.next.appointmentId)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Recent appointments */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white fw-semibold border-0 pt-3">Recent Appointments</div>
        <div className="card-body p-0">
          <table className="table table-hover mb-0">
            <thead className="table-light">
              <tr><th>Doctor</th><th>Service</th><th>Date</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.recent.length === 0
                ? <tr><td colSpan={4} className="text-center text-muted py-4">No recent appointments.</td></tr>
                : data.recent.map(a => (
                    <tr key={a.appointmentId}>
                      <td>{a.doctorName}</td>
                      <td>{a.service}</td>
                      <td>{new Date(a.startAt).toLocaleDateString()}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  )
}
