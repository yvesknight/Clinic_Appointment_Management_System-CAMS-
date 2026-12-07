import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const displayOrder = [1, 2, 3, 4, 5, 6, 0] // Monday through Sunday

function createSlot(dayOfWeek, startTime = '08:00:00', endTime = '16:00:00') {
  return {
    _uid: `${dayOfWeek}-${Math.random().toString(36).slice(2, 8)}`,
    dayOfWeek,
    startTime,
    endTime,
  }
}

const scheduleStyles = `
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
  .day-matrix-row {
    padding: 0.9rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .day-matrix-row:last-child {
    border-bottom: none;
  }
  .day-matrix-row.inactive {
    background-color: #fafbfc;
  }
  .minimal-switch {
    width: 2.25rem !important;
    height: 1.2rem !important;
    cursor: pointer;
  }
  .minimal-switch:checked {
    background-color: #2563eb;
    border-color: #2563eb;
  }
  .time-input-clean {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 0.38rem 0.65rem;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .time-input-clean:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .minimal-label {
    font-size: 0.8rem;
    font-weight: 600;
    color: #334155;
    margin-bottom: 0.35rem;
  }
  .minimal-input {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 0.55rem 0.8rem;
    font-size: 0.875rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .btn-icon-subtle {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: #64748b;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-icon-subtle:hover {
    background: #f1f5f9;
    color: #0f172a;
  }
  .btn-icon-danger:hover {
    background: #fef2f2;
    color: #dc2626;
  }
  .btn-dark-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 0.55rem 1.15rem;
    transition: background-color 0.15s ease;
  }
  .btn-dark-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-dark-minimal:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .exception-item {
    padding: 0.9rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .exception-item:last-child {
    border-bottom: none;
  }
  .exception-item:hover {
    background-color: #f8fafc;
  }
`

export default function DoctorSchedules() {
  const [schedule, setSchedule]               = useState([])
  const [loadingSchedule, setLoadingSchedule] = useState(true)
  const [saving, setSaving]                   = useState(false)
  const [msg, setMsg]                         = useState({ type: '', text: '' })

  const [periods, setPeriods]                 = useState([])
  const [loadingPeriods, setLoadingPeriods]   = useState(true)
  const [form, setForm]                       = useState({ startAt: '', endAt: '', reason: '' })
  const [addingPeriod, setAddingPeriod]       = useState(false)

  useEffect(() => {
    doctorService
      .getSchedules()
      .then((r) => {
        const rows = r.data.length > 0 ? r.data : [createSlot(1)]
        setSchedule(
          rows.map((row) => ({
            ...row,
            _uid: row._uid || `${row.dayOfWeek}-${Math.random().toString(36).slice(2, 8)}`,
          }))
        )
      })
      .finally(() => setLoadingSchedule(false))
  }, [])

  const loadPeriods = () => {
    setLoadingPeriods(true)
    doctorService
      .getUnavailability()
      .then((r) => setPeriods(r.data))
      .finally(() => setLoadingPeriods(false))
  }

  useEffect(loadPeriods, [])

  function toggleDay(dayIndex) {
    const exists = schedule.some((s) => Number(s.dayOfWeek) === dayIndex)
    if (exists) {
      setSchedule((prev) => prev.filter((s) => Number(s.dayOfWeek) !== dayIndex))
    } else {
      setSchedule((prev) => [...prev, createSlot(dayIndex)])
    }
  }

  function addSlotForDay(dayIndex) {
    const daySlots = schedule.filter((s) => Number(s.dayOfWeek) === dayIndex)
    const lastSlot = daySlots[daySlots.length - 1]
    // Suggest an afternoon shift if a morning shift already exists
    const nextStart = lastSlot?.endTime === '12:00:00' ? '13:00:00' : '13:00:00'
    const nextEnd   = '17:00:00'
    setSchedule((prev) => [...prev, createSlot(dayIndex, nextStart, nextEnd)])
  }

  function updateSlot(uid, field, value) {
    setSchedule((prev) =>
      prev.map((row) => (row._uid === uid ? { ...row, [field]: value } : row))
    )
  }

  function removeSlot(uid) {
    setSchedule((prev) => prev.filter((row) => row._uid !== uid))
  }

  function applyWeekdayPreset() {
    const weekdays = [1, 2, 3, 4, 5].map((d) => createSlot(d, '08:00:00', '16:00:00'))
    setSchedule(weekdays)
    setMsg({ type: '', text: '' })
  }

  async function handleSave() {
    setMsg({ type: '', text: '' })
    for (const row of schedule) {
      if (row.endTime <= row.startTime) {
        setMsg({
          type: 'danger',
          text: `End time must be after start time for ${days[row.dayOfWeek]}.`,
        })
        return
      }
    }

    setSaving(true)
    try {
      await doctorService.replaceSchedules(
        schedule.map((s) => ({
          dayOfWeek: Number(s.dayOfWeek),
          startTime: s.startTime,
          endTime:   s.endTime,
        }))
      )
      setMsg({ type: 'success', text: 'Weekly availability saved successfully.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleAddPeriod(e) {
    e.preventDefault()
    if (form.endAt && form.startAt && new Date(form.endAt) <= new Date(form.startAt)) {
      setMsg({ type: 'danger', text: 'End date & time must be after start date & time.' })
      return
    }

    setAddingPeriod(true)
    setMsg({ type: '', text: '' })
    try {
      await doctorService.addUnavailability(form)
      setMsg({ type: 'success', text: 'Time-off period added.' })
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
      setPeriods((prev) => prev.filter((p) => p.unavailabilityId !== id))
      setMsg({ type: 'success', text: 'Time-off period removed.' })
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Could not remove that period.' })
    }
  }

  const activeDaysCount = new Set(schedule.map((s) => Number(s.dayOfWeek))).size

  return (
    <DashboardLayout>
      <style>{scheduleStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Schedule Configuration</div>
          <h4 className="fw-bold text-dark mb-1" style={{ letterSpacing: '-0.02em' }}>
            My Availability
          </h4>
          <p className="text-muted small mb-0">
            Configure recurring weekly hours and block specific dates for time off.
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
            onClick={applyWeekdayPreset}
            disabled={loadingSchedule || saving}
          >
            Mon–Fri (08:00–16:00)
          </button>
          <button
            type="button"
            className="btn-dark-minimal d-flex align-items-center gap-2"
            onClick={handleSave}
            disabled={loadingSchedule || saving}
          >
            {saving && <span className="spinner-border spinner-border-sm" />}
            <span>Save Schedule</span>
          </button>
        </div>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: 7-Day Toggleable Working Hours Matrix */}
        <div className="col-lg-7">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Weekly Working Hours</span>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {activeDaysCount} {activeDaysCount === 1 ? 'day' : 'days'} active
              </span>
            </div>

            {loadingSchedule ? (
              <div className="p-4">
                <LoadingSpinner />
              </div>
            ) : (
              <div>
                {displayOrder.map((dayIndex) => {
                  const daySlots = schedule.filter((s) => Number(s.dayOfWeek) === dayIndex)
                  const isActive = daySlots.length > 0

                  return (
                    <div
                      key={dayIndex}
                      className={`day-matrix-row d-flex align-items-start justify-content-between flex-wrap gap-3 ${
                        !isActive ? 'inactive' : ''
                      }`}
                    >
                      {/* Day Toggle Switch */}
                      <div
                        className="d-flex align-items-center gap-3 pt-1"
                        style={{ minWidth: 145 }}
                      >
                        <div className="form-check form-switch mb-0">
                          <input
                            className="form-check-input minimal-switch"
                            type="checkbox"
                            id={`day-toggle-${dayIndex}`}
                            checked={isActive}
                            onChange={() => toggleDay(dayIndex)}
                          />
                        </div>
                        <label
                          htmlFor={`day-toggle-${dayIndex}`}
                          className={`fw-semibold small mb-0 ${
                            isActive ? 'text-dark' : 'text-muted'
                          }`}
                          style={{ cursor: 'pointer' }}
                        >
                          {days[dayIndex]}
                        </label>
                      </div>

                      {/* Time Slots or Unavailable Indicator */}
                      {isActive ? (
                        <div className="d-flex flex-column gap-2 flex-grow-1" style={{ maxWidth: 360 }}>
                          {daySlots.map((slot, slotIdx) => (
                            <div
                              key={slot._uid}
                              className="d-flex align-items-center justify-content-end gap-2"
                            >
                              <input
                                type="time"
                                className="time-input-clean"
                                value={slot.startTime?.substring(0, 5)}
                                onChange={(e) =>
                                  updateSlot(slot._uid, 'startTime', `${e.target.value}:00`)
                                }
                              />
                              <span className="text-muted small">–</span>
                              <input
                                type="time"
                                className="time-input-clean"
                                value={slot.endTime?.substring(0, 5)}
                                onChange={(e) =>
                                  updateSlot(slot._uid, 'endTime', `${e.target.value}:00`)
                                }
                              />

                              {slotIdx === 0 ? (
                                <button
                                  type="button"
                                  title="Add split shift"
                                  className="btn-icon-subtle"
                                  onClick={() => addSlotForDay(dayIndex)}
                                >
                                  <i className="bi bi-plus-lg" style={{ fontSize: '0.8rem' }} />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="Remove shift"
                                  className="btn-icon-subtle btn-icon-danger"
                                  onClick={() => removeSlot(slot._uid)}
                                >
                                  <i className="bi bi-x-lg" style={{ fontSize: '0.8rem' }} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-muted small py-1">Unavailable</div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Time Off & Unavailability Exceptions */}
        <div className="col-lg-5">
          {/* Add Time Off Form */}
          <div className="surface-box overflow-hidden mb-4">
            <div
              className="px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Block Time Off</span>
            </div>

            <form onSubmit={handleAddPeriod} className="p-4">
              <div className="mb-3">
                <label className="form-label minimal-label">Start Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control minimal-input"
                  value={form.startAt}
                  onChange={(e) => setForm((p) => ({ ...p, startAt: e.target.value }))}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label minimal-label">End Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control minimal-input"
                  value={form.endAt}
                  onChange={(e) => setForm((p) => ({ ...p, endAt: e.target.value }))}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label minimal-label">
                  Reason <span className="text-muted fw-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  className="form-control minimal-input"
                  placeholder="e.g. Conference, Annual leave…"
                  value={form.reason}
                  onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                />
              </div>

              <button
                type="submit"
                className="btn-dark-minimal w-100"
                disabled={addingPeriod}
              >
                {addingPeriod && <span className="spinner-border spinner-border-sm me-2" />}
                Add Unavailable Period
              </button>
            </form>
          </div>

          {/* Scheduled Exceptions List */}
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Scheduled Time Off</span>
              {!loadingPeriods && periods.length > 0 && (
                <span className="badge rounded-pill bg-light text-dark border fw-medium">
                  {periods.length}
                </span>
              )}
            </div>

            {loadingPeriods ? (
              <div className="p-4">
                <LoadingSpinner />
              </div>
            ) : periods.length === 0 ? (
              <div className="text-center py-4 px-3">
                <p className="text-muted small mb-0">No upcoming time-off blocks.</p>
              </div>
            ) : (
              <div>
                {periods.map((u) => {
                  const startObj = new Date(u.startAt)
                  const endObj   = new Date(u.endAt)

                  return (
                    <div
                      key={u.unavailabilityId}
                      className="exception-item d-flex align-items-center justify-content-between gap-3"
                    >
                      <div className="overflow-hidden">
                        <div className="fw-semibold text-dark small text-truncate">
                          {u.reason || 'Unavailable'}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                          {startObj.toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          {startObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {' → '}
                          {endObj.toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          {endObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        title="Remove"
                        className="btn-icon-subtle btn-icon-danger flex-shrink-0"
                        onClick={() => handleDeletePeriod(u.unavailabilityId)}
                      >
                        <i className="bi bi-trash" style={{ fontSize: '0.85rem' }} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}