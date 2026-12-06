import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

const filters = ['All', 'Today', 'This Week', 'Pending', 'Completed']

export default function DoctorAppointments() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [filter, setFilter]             = useState('All')
  const [loading, setLoading]           = useState(true)
  const [msg, setMsg]                   = useState({ type: '', text: '' })

  function load(f) {
    setLoading(true)
    doctorService.getAppointments(f)
      .then(r => setAppointments(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(filter), [filter])

  async function updateStatus(id, status) {
    try {
      await doctorService.updateAppointmentStatus(id, status)
      setMsg({ type: 'success', text: `Status updated to "${status}".` })
      load(filter)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">My Appointments</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {/* Filter tabs */}
      <div className="mb-3">
        {filters.map(f => (
          <button key={f}
            className={`btn btn-sm me-2 mb-2 ${filter === f ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {loading
        ? <LoadingSpinner />
        : <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr><th>Patient</th><th>Service</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {appointments.length === 0
                    ? <tr><td colSpan={5} className="text-center text-muted py-4">No appointments found.</td></tr>
                    : appointments.map(a => (
                        <tr key={a.appointmentId}>
                          <td className="fw-semibold">{a.patientName}</td>
                          <td>{a.serviceName}</td>
                          <td>{new Date(a.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td>
                          <td><StatusBadge status={a.status} /></td>
                          <td>
                            <button className="btn btn-sm btn-outline-secondary me-1"
                              onClick={() => navigate(`/doctor/appointments/${a.appointmentId}`)}>
                              <i className="bi bi-eye" />
                            </button>
                            {a.status === 'Pending' && (
                              <button className="btn btn-sm btn-primary me-1"
                                onClick={() => updateStatus(a.appointmentId, 'Approved')}>
                                Approve
                              </button>
                            )}
                            {a.status === 'Approved' && (
                              <button className="btn btn-sm btn-success me-1"
                                onClick={() => updateStatus(a.appointmentId, 'Completed')}>
                                Complete
                              </button>
                            )}
                            {(a.status === 'Approved' || a.status === 'Pending') && (
                              <button className="btn btn-sm btn-outline-danger"
                                onClick={() => updateStatus(a.appointmentId, 'Cancelled')}>
                                Cancel
                              </button>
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
