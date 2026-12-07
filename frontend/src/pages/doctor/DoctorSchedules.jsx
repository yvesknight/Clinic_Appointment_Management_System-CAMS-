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
  const [loadingSchedule, setLoadingSchedule] = useState(true)
  const [saving, setSaving]     = useState(false)
  const [msg, setMsg]           = useState({ type: '', text: '' })

  const [periods, setPeriods]   = useState([])
  const [loadingPeriods, setLoadingPeriods] = useState(true)
  const [form, setForm]         = useState({ startAt: '', endAt: '', reason: '' })
  const [addingPeriod, setAddingPeriod] = useState(false)

  useEffect(() => {
    doctorService.getSchedules()
      .then(r => setSchedule(r.data.length > 0 ? r.data : [emptyRow()]))
      .finally(() => setLoadingSchedule(false))
  }, [])

  const loadPeriods = () => {
    setLoadingPeriods(true)
    doctorService.getUnavailability().then(r => setPeriods(r.data)).finally(() => setLoadingPeriods(false))
  }

  useEffect(loadPeriods, [])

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
    for (const row of schedule) {
      if (row.endTime <= row.startTime) {
        setMsg({ type: 'danger', text: `End time must be after start time for ${days[row.dayOfWeek]}.` })
        return
      }
    }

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

  async function handleAddPeriod(e) {
    e.preventDefault()
    setAddingPeriod(true)
    try {
      await doctorService.addUnavailability(form)
      setMsg({ type: 'success', text: 'Unavailability period added.' })
      setForm({ startAt: '', endAt: '', reason: '' })
      loadPeriods()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Failed to add period.' })
    } finally {
      setAddingPeriod(false)
    }
  }

  async function handleDeletePeriod(id) {
    try {
      await doctorService.deleteUnavailability(id)
      setPeriods(prev => prev.filter(p => p.unavailabilityId !== id))
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Could not remove that period.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-1">My Availability</h4>
      <p className="text-muted mb-4">
        Your weekly working hours decide when patients can book with you. Add a specific
        unavailability period for one-off exceptions, like a vacation or a single day off —
        patients won't be able to book inside either.
      </p>

      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-4">
        {/* Weekly working hours */}
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white fw-semibold border-0 pt-3 d-flex justify-content-between align-items-center">
              Weekly Working Hours
              <button className="btn btn-outline-secondary btn-sm" onClick={addRow}>
                <i className="bi bi-plus me-1" />Add Row
              </button>
            </div>
            <div className="card-body">
              {loadingSchedule ? <LoadingSpinner /> : (
                <>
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
                    <p className="text-muted text-center py-3">No working hours set. Click "Add Row" to begin.</p>
                  )}
                  <button className="btn btn-primary mt-2" onClick={handleSave} disabled={saving}>
                    {saving ? <span className="spinner-border spinner-border-sm me-1" /> : null}
                    Save Schedule
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Unavailability periods */}
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Add Unavailable Period</div>
            <div className="card-body">
              <form onSubmit={handleAddPeriod}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Start</label>
                  <input type="datetime-local" className="form-control"
                    value={form.startAt} onChange={e => setForm(p => ({ ...p, startAt: e.target.value }))} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">End</label>
                  <input type="datetime-local" className="form-control"
                    value={form.endAt} onChange={e => setForm(p => ({ ...p, endAt: e.target.value }))} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Reason (optional)</label>
                  <input className="form-control"
                    value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={addingPeriod}>
                  {addingPeriod ? <span className="spinner-border spinner-border-sm me-1" /> : null}
                  Add
                </button>
              </form>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Unavailable Periods</div>
            <div className="card-body p-0">
              {loadingPeriods ? <LoadingSpinner /> : (
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr><th>Start</th><th>End</th><th>Reason</th><th></th></tr>
                  </thead>
                  <tbody>
                    {periods.length === 0
                      ? <tr><td colSpan={4} className="text-center text-muted py-4">No unavailability periods.</td></tr>
                      : periods.map(u => (
                          <tr key={u.unavailabilityId}>
                            <td>{new Date(u.startAt).toLocaleString()}</td>
                            <td>{new Date(u.endAt).toLocaleString()}</td>
                            <td>{u.reason ?? '—'}</td>
                            <td>
                              <button className="btn btn-sm btn-outline-danger"
                                onClick={() => handleDeletePeriod(u.unavailabilityId)}>
                                <i className="bi bi-trash" />
                              </button>
                            </td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
