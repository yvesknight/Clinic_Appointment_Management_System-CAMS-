import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function emptyRow() {
  return { dayOfWeek: 1, startTime: '08:00:00', endTime: '16:00:00' }
}

export default function DoctorSchedules() {
  const [schedule, setSchedule] = useState([])
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })

  useEffect(() => {
    doctorService.getSchedules()
      .then(r => setSchedule(r.data.length > 0 ? r.data : [emptyRow()]))
      .finally(() => setLoading(false))
  }, [])

  function handleChange(index, field, value) {
    setSchedule(prev => prev.map((row, i) => i === index ? { ...row, [field]: value } : row))
  }

  function addRow() {
    setSchedule(prev => [...prev, emptyRow()])
  }

  function removeRow(index) {
    setSchedule(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    setSaving(true)
    try {
      await doctorService.replaceSchedules(schedule.map(s => ({
        dayOfWeek: Number(s.dayOfWeek),
        startTime: s.startTime,
        endTime:   s.endTime,
      })))
      setMsg({ type: 'success', text: 'Schedule saved successfully.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h4 className="fw-bold mb-0">My Schedule</h4>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm" onClick={addRow}>
            <i className="bi bi-plus me-1" />Add Row
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner-border spinner-border-sm me-1" /> : null}
            Save Schedule
          </button>
        </div>
      </div>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="card border-0 shadow-sm">
        <div className="card-body">
          {schedule.map((row, i) => (
            <div key={i} className="row g-2 align-items-center mb-2">
              <div className="col-md-4">
                <select className="form-select" value={row.dayOfWeek}
                  onChange={e => handleChange(i, 'dayOfWeek', e.target.value)}>
                  {days.map((d, idx) => <option key={idx} value={idx}>{d}</option>)}
                </select>
              </div>
              <div className="col-md-3">
                <input type="time" className="form-control" value={row.startTime?.substring(0,5)}
                  onChange={e => handleChange(i, 'startTime', e.target.value + ':00')} />
              </div>
              <div className="col-md-3">
                <input type="time" className="form-control" value={row.endTime?.substring(0,5)}
                  onChange={e => handleChange(i, 'endTime', e.target.value + ':00')} />
              </div>
              <div className="col-md-2">
                <button className="btn btn-outline-danger btn-sm w-100"
                  onClick={() => removeRow(i)}>
                  <i className="bi bi-trash" />
                </button>
              </div>
            </div>
          ))}
          {schedule.length === 0 && (
            <p className="text-muted text-center py-3">No schedule rows. Click "Add Row" to begin.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
