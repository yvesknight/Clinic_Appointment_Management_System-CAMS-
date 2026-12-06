import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

export default function DoctorAppointmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [appt, setAppt]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  useEffect(() => {
    doctorService.getAppointment(id)
      .then(r => setAppt(r.data))
      .catch(() => navigate('/doctor/appointments'))
      .finally(() => setLoading(false))
  }, [id]) // eslint-disable-line

  async function updateStatus(status) {
    try {
      await doctorService.updateAppointmentStatus(id, status)
      setAppt(prev => ({ ...prev, status }))
      setMsg({ type: 'success', text: `Status updated to "${status}".` })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center gap-3 mb-4">
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left me-1" />Back
        </button>
        <h4 className="fw-bold mb-0">Appointment #{appt.appointmentId}</h4>
        <StatusBadge status={appt.status} />
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-4">
        <div className="col-md-6">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Patient Details</div>
            <div className="card-body">
              <dl className="row mb-0">
                <dt className="col-5 text-muted">Name</dt>      <dd className="col-7">{appt.patientName}</dd>
                <dt className="col-5 text-muted">Email</dt>     <dd className="col-7">{appt.patientEmail}</dd>
                <dt className="col-5 text-muted">Phone</dt>     <dd className="col-7">{appt.patientPhone ?? '—'}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Appointment Details</div>
            <div className="card-body">
              <dl className="row mb-0">
                <dt className="col-5 text-muted">Service</dt>   <dd className="col-7">{appt.serviceName}</dd>
                <dt className="col-5 text-muted">Start</dt>     <dd className="col-7">{new Date(appt.startAt).toLocaleString()}</dd>
                <dt className="col-5 text-muted">End</dt>       <dd className="col-7">{new Date(appt.endAt).toLocaleString()}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Status actions */}
      {appt.status === 'Pending' && (
        <div className="mt-4 d-flex gap-2">
          <button className="btn btn-primary" onClick={() => updateStatus('Approved')}>Approve</button>
          <button className="btn btn-outline-danger" onClick={() => updateStatus('Cancelled')}>Cancel</button>
        </div>
      )}
      {appt.status === 'Approved' && (
        <div className="mt-4 d-flex gap-2">
          <button className="btn btn-success" onClick={() => updateStatus('Completed')}>Mark Completed</button>
          <button className="btn btn-outline-danger" onClick={() => updateStatus('Cancelled')}>Cancel</button>
        </div>
      )}
    </DashboardLayout>
  )
}
