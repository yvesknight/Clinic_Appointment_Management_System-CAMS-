import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

const detailStyles = `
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
  .btn-back-minimal {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    border: 1px solid #eef0f4;
    background: #ffffff;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-back-minimal:hover {
    background: #f8fafc;
    border-color: #cbd5e1;
    color: #0f172a;
  }
  .patient-avatar-lg {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 700;
    font-size: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .detail-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.85rem 0;
    border-bottom: 1px solid #f1f5f9;
    font-size: 0.88rem;
  }
  .detail-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .detail-row:first-child {
    padding-top: 0;
  }
  .btn-action-approve {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 9px;
    font-size: 0.82rem;
    font-weight: 500;
    padding: 0.45rem 1rem;
    transition: background-color 0.15s ease;
  }
  .btn-action-approve:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-action-complete {
    background-color: #16a34a;
    color: #ffffff;
    border: none;
    border-radius: 9px;
    font-size: 0.82rem;
    font-weight: 500;
    padding: 0.45rem 1rem;
    transition: background-color 0.15s ease;
  }
  .btn-action-complete:hover:not(:disabled) {
    background-color: #15803d;
    color: #ffffff;
  }
  .btn-action-cancel {
    background-color: transparent;
    color: #dc2626;
    border: 1px solid #fecaca;
    border-radius: 9px;
    font-size: 0.82rem;
    font-weight: 500;
    padding: 0.45rem 0.95rem;
    transition: all 0.15s ease;
  }
  .btn-action-cancel:hover:not(:disabled) {
    background-color: #fef2f2;
    border-color: #dc2626;
  }
`

export default function DoctorAppointmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [appt, setAppt]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  useEffect(() => {
    doctorService
      .getAppointment(id)
      .then((r) => setAppt(r.data))
      .catch(() => navigate('/doctor/appointments'))
      .finally(() => setLoading(false))
  }, [id]) // eslint-disable-line

  async function updateStatus(status) {
    if (status === 'Cancelled' && !window.confirm('Cancel this appointment?')) return
    setUpdating(true)
    setMsg({ type: '', text: '' })
    try {
      await doctorService.updateAppointmentStatus(id, status)
      setAppt((prev) => ({ ...prev, status }))
      setMsg({ type: 'success', text: `Appointment marked as ${status.toLowerCase()}.` })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Update failed.' })
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  const startObj = new Date(appt.startAt)
  const endObj   = new Date(appt.endAt)
  const durationMins = Math.max(0, Math.round((endObj - startObj) / 60000))

  const initials =
    appt.patientName
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'PT'

  return (
    <DashboardLayout>
      <style>{detailStyles}</style>

      {/* Top Header with Inline Status Actions */}
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
        <div className="d-flex align-items-center gap-3">
          <button
            type="button"
            className="btn-back-minimal"
            title="Back"
            onClick={() => navigate(-1)}
          >
            <i className="bi bi-arrow-left" />
          </button>
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="micro-label">Appointment #{appt.appointmentId}</span>
              <StatusBadge status={appt.status} />
            </div>
            <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
              {appt.serviceName}
            </h4>
          </div>
        </div>

        {/* Status Actions in Header */}
        <div className="d-flex align-items-center gap-2">
          {appt.status === 'Pending' && (
            <>
              <button
                type="button"
                className="btn-action-approve"
                disabled={updating}
                onClick={() => updateStatus('Approved')}
              >
                Approve Request
              </button>
              <button
                type="button"
                className="btn-action-cancel"
                disabled={updating}
                onClick={() => updateStatus('Cancelled')}
              >
                Decline
              </button>
            </>
          )}

          {appt.status === 'Approved' && (
            <>
              <button
                type="button"
                className="btn-action-complete"
                disabled={updating}
                onClick={() => updateStatus('Completed')}
              >
                Mark Completed
              </button>
              <button
                type="button"
                className="btn-action-cancel"
                disabled={updating}
                onClick={() => updateStatus('Cancelled')}
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Two-Column Detail Cards */}
      <div className="row g-4 align-items-start">
        {/* Patient Details Card */}
        <div className="col-lg-6">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Patient Information</span>
            </div>

            <div className="p-4">
              {/* Patient Identity Banner */}
              <div
                className="d-flex align-items-center gap-3 pb-3 mb-3"
                style={{ borderBottom: '1px solid #f1f5f9' }}
              >
                <div className="patient-avatar-lg">{initials}</div>
                <div className="overflow-hidden">
                  <div className="fw-bold text-dark text-truncate">{appt.patientName}</div>
                  <div className="text-muted small text-truncate">{appt.patientEmail}</div>
                </div>
              </div>

              <div>
                <div className="detail-row">
                  <span className="text-muted">Email</span>
                  <span className="fw-medium text-dark">{appt.patientEmail || '—'}</span>
                </div>
                <div className="detail-row">
                  <span className="text-muted">Phone</span>
                  <span className="fw-medium text-dark">{appt.patientPhone || '—'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Consultation Schedule Card */}
        <div className="col-lg-6">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Consultation Schedule</span>
            </div>

            <div className="p-4">
              <div className="detail-row">
                <span className="text-muted">Service</span>
                <span className="fw-semibold text-dark">{appt.serviceName}</span>
              </div>

              <div className="detail-row">
                <span className="text-muted">Date</span>
                <span className="fw-medium text-dark">
                  {startObj.toLocaleDateString([], {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="detail-row">
                <span className="text-muted">Time Window</span>
                <span className="fw-medium text-dark">
                  {startObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {' – '}
                  {endObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div className="detail-row">
                <span className="text-muted">Duration</span>
                <span className="fw-medium text-dark">
                  {durationMins > 0 ? `${durationMins} mins` : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}