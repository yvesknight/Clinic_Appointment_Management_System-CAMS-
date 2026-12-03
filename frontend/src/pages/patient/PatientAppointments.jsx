import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

export default function PatientAppointments() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading]           = useState(true)
  const [msg, setMsg]                   = useState({ type: '', text: '' })

  const load = () => {
    patientService.getAppointments().then(r => setAppointments(r.data)).finally(() => setLoading(false))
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

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="fw-bold mb-0">My Appointments</h4>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/patient/book')}>
          <i className="bi bi-plus me-1" />Book New
        </button>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {loading ? <LoadingSpinner /> : (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr><th>Doctor</th><th>Service</th><th>Date & Time</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {appointments.length === 0
                  ? <tr><td colSpan={5} className="text-center text-muted py-4">No appointments found.</td></tr>
                  : appointments.map(a => (
                      <tr key={a.appointmentId}>
                        <td>{a.doctorName}</td>
                        <td>{a.service}</td>
                        <td>{new Date(a.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td>
                        <td><StatusBadge status={a.status} /></td>
                        <td>
                          {(a.status === 'Confirmed' || a.status === 'Scheduled') && (
                            <>
                              <button className="btn btn-sm btn-outline-primary me-1"
                                onClick={() => navigate(`/patient/appointments/${a.appointmentId}/reschedule`)}>
                                Reschedule
                              </button>
                              <button className="btn btn-sm btn-outline-danger"
                                onClick={() => handleCancel(a.appointmentId)}>
                                Cancel
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
