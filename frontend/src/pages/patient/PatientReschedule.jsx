import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

const rescheduleStyles = `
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
  .minimal-label {
    font-size: 0.8rem;
    font-weight: 600;
    color: #334155;
    margin-bottom: 0.4rem;
  }
  .minimal-input {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 0.6rem 0.85rem;
    font-size: 0.9rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .slot-preview {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    padding: 0.85rem 1rem;
  }
  .btn-confirm-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.875rem;
    font-weight: 500;
    padding: 0.6rem 1.25rem;
    transition: background-color 0.15s ease;
  }
  .btn-confirm-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-confirm-minimal:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`

export default function PatientReschedule() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm]     = useState({ date: '', startTime: '', endTime: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg]       = useState({ type: '', text: '' })

  async function handleSubmit(e) {
    e.preventDefault()
    const newStartAt = new Date(`${form.date}T${form.startTime}`)
    const newEndAt   = new Date(`${form.date}T${form.endTime}`)

    if (newEndAt <= newStartAt) {
      setMsg({ type: 'danger', text: 'End time must be after start time.' })
      return
    }

    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      await patientService.rescheduleAppointment(id, {
        newStartAt: newStartAt.toISOString(),
        newEndAt:   newEndAt.toISOString(),
      })
      setMsg({ type: 'success', text: 'Appointment rescheduled. Redirecting…' })
      setTimeout(() => navigate('/patient/appointments'), 1500)
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Reschedule failed.' })
    } finally {
      setSaving(false)
    }
  }

  // Format a clean live summary when date & times are selected
  const hasCompleteSelection = form.date && form.startTime && form.endTime
  const previewStart = hasCompleteSelection
    ? new Date(`${form.date}T${form.startTime}`)
    : null
  const previewEnd = hasCompleteSelection
    ? new Date(`${form.date}T${form.endTime}`)
    : null
  const isValidRange = previewStart && previewEnd && previewEnd > previewStart

  return (
    <DashboardLayout>
      <style>{rescheduleStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-center gap-3 mb-4">
        <button
          type="button"
          className="btn-back-minimal"
          title="Back"
          onClick={() => navigate(-1)}
        >
          <i className="bi bi-arrow-left" />
        </button>
        <div>
          <div className="micro-label mb-1">Appointment #{id}</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Reschedule Visit
          </h4>
        </div>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="surface-box overflow-hidden" style={{ maxWidth: 520 }}>
        <div
          className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
          style={{ borderColor: '#eef0f4' }}
        >
          <span className="fw-semibold text-dark small">Select New Date & Time</span>
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
            Local time
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4">
          <div className="mb-3">
            <label className="form-label minimal-label">New Date</label>
            <input
              type="date"
              className="form-control minimal-input"
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              min={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          <div className="row g-3 mb-4">
            <div className="col-sm-6">
              <label className="form-label minimal-label">Start Time</label>
              <input
                type="time"
                className="form-control minimal-input"
                value={form.startTime}
                onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                required
              />
            </div>
            <div className="col-sm-6">
              <label className="form-label minimal-label">End Time</label>
              <input
                type="time"
                className="form-control minimal-input"
                value={form.endTime}
                onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                required
              />
            </div>
          </div>

          {/* Live Slot Confirmation Preview */}
          {hasCompleteSelection && (
            <div className="slot-preview mb-4 d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <i
                  className={`bi ${
                    isValidRange ? 'bi-calendar-check text-primary' : 'bi-exclamation-circle text-danger'
                  }`}
                />
                <div className="small">
                  {isValidRange ? (
                    <>
                      <span className="fw-semibold text-dark">
                        {previewStart.toLocaleDateString([], {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="text-muted ms-2">
                        {previewStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {' – '}
                        {previewEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </>
                  ) : (
                    <span className="text-danger fw-medium">
                      End time must be later than start time
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div
            className="d-flex align-items-center justify-content-end gap-2 pt-3"
            style={{ borderTop: '1px solid #f1f5f9' }}
          >
            <button
              type="button"
              className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
              onClick={() => navigate(-1)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-confirm-minimal"
              disabled={saving || (hasCompleteSelection && !isValidRange)}
            >
              {saving && <span className="spinner-border spinner-border-sm me-2" />}
              Confirm Reschedule
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}