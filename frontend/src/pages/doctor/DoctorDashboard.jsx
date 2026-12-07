import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { doctorService } from '../../services/doctorService'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const fullDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const doctorDashboardStyles = `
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
  .kpi-card {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
    padding: 1.25rem;
    transition: border-color 0.15s ease;
  }
  .kpi-card:hover {
    border-color: #cbd5e1;
  }
  .kpi-icon-pill {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.05rem;
  }
  .timeline-item {
    position: relative;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .timeline-item:last-child {
    border-bottom: none;
  }
  .timeline-item:hover {
    background-color: #f8fafc;
  }
  .time-slot-pill {
    font-variant-numeric: tabular-nums;
    font-size: 0.8rem;
    font-weight: 600;
    color: #0f172a;
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    border-radius: 8px;
    padding: 0.35rem 0.65rem;
    min-width: 76px;
    text-align: center;
    flex-shrink: 0;
  }
  .patient-avatar {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 0.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .day-row {
    padding: 0.65rem 0.85rem;
    border-radius: 10px;
    font-size: 0.85rem;
    transition: background-color 0.15s ease;
  }
  .day-row-active {
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
  }
  .day-row-off {
    color: #94a3b8;
  }
  .day-badge {
    width: 38px;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }
`

export default function DoctorDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    doctorService
      .getDashboard()
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  const todayIndex = new Date().getDay()
  const formattedToday = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  // Group schedule slots by dayOfWeek (0–6)
  const scheduleByDay = days.map((shortLabel, idx) => ({
    dayIndex: idx,
    shortLabel,
    fullLabel: fullDays[idx],
    slots: (data.schedule ?? []).filter((s) => s.dayOfWeek === idx),
  }))

  return (
    <DashboardLayout>
      <style>{doctorDashboardStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">{formattedToday}</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Welcome, Dr. {data.doctorName}
          </h4>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Link
            to="/doctor/schedules"
            className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-dark fw-medium d-flex align-items-center gap-2"
          >
            <i className="bi bi-clock text-muted" />
            <span>Availability</span>
          </Link>
          <Link
            to="/doctor/appointments"
            className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium d-flex align-items-center gap-2"
          >
            <i className="bi bi-calendar-check" />
            <span>All Appointments</span>
          </Link>
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="kpi-card d-flex align-items-center justify-content-between">
            <div>
              <div className="text-muted small fw-medium mb-1">Today's Consultations</div>
              <div className="fs-3 fw-bold text-dark lh-1">{data.todayAppointments}</div>
            </div>
            <div className="kpi-icon-pill bg-primary bg-opacity-10 text-primary">
              <i className="bi bi-calendar-day" />
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="kpi-card d-flex align-items-center justify-content-between">
            <div>
              <div className="text-muted small fw-medium mb-1">Scheduled This Week</div>
              <div className="fs-3 fw-bold text-dark lh-1">{data.weekAppointments}</div>
            </div>
            <div className="kpi-icon-pill bg-info bg-opacity-10 text-info">
              <i className="bi bi-calendar-week" />
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="kpi-card d-flex align-items-center justify-content-between">
            <div>
              <div className="text-muted small fw-medium mb-1">Pending Confirmations</div>
              <div className="d-flex align-items-baseline gap-2">
                <span className="fs-3 fw-bold text-dark lh-1">
                  {data.pendingConfirmations}
                </span>
                {data.pendingConfirmations > 0 && (
                  <Link
                    to="/doctor/appointments"
                    className="text-decoration-none fw-medium text-warning"
                    style={{ fontSize: '0.78rem' }}
                  >
                    Review <i className="bi bi-arrow-right" />
                  </Link>
                )}
              </div>
            </div>
            <div className="kpi-icon-pill bg-warning bg-opacity-10 text-warning">
              <i className="bi bi-hourglass-split" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Today's Chronological Agenda */}
        <div className="col-lg-7">
          <div className="surface-box overflow-hidden">
            <div
              className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <div className="d-flex align-items-center gap-2">
                <span className="fw-semibold text-dark small">Today's Agenda</span>
                <span className="badge rounded-pill bg-light text-dark border fw-medium">
                  {data.todayAppointmentList.length}
                </span>
              </div>
              <Link
                to="/doctor/appointments"
                className="text-decoration-none small text-muted fw-medium"
              >
                Manage <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>

            {data.todayAppointmentList.length === 0 ? (
              <div className="text-center py-5 px-3">
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-muted mb-3"
                  style={{ width: 44, height: 44 }}
                >
                  <i className="bi bi-calendar2-check fs-5" />
                </div>
                <div className="fw-semibold text-dark small mb-1">Clear schedule today</div>
                <p className="text-muted small mb-0">
                  You have no consultations booked for the rest of today.
                </p>
              </div>
            ) : (
              <div>
                {data.todayAppointmentList.map((a) => {
                  const initials =
                    a.patientName
                      ?.split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || 'PT'

                  return (
                    <div
                      key={a.appointmentId}
                      className="timeline-item d-flex align-items-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 overflow-hidden">
                        <div className="time-slot-pill">
                          {new Date(a.startAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>

                        <div className="patient-avatar">{initials}</div>

                        <div className="overflow-hidden">
                          <div className="fw-semibold text-dark small text-truncate">
                            {a.patientName}
                          </div>
                          <div
                            className="text-muted text-truncate"
                            style={{ fontSize: '0.8rem' }}
                          >
                            {a.serviceName}
                          </div>
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        <StatusBadge status={a.status} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Full 7-Day Availability Matrix */}
        <div className="col-lg-5">
          <div className="surface-box p-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <div>
                <div className="micro-label mb-1">Working Hours</div>
                <span className="fw-semibold text-dark small">Weekly Availability</span>
              </div>
              <Link
                to="/doctor/schedules"
                className="text-decoration-none small fw-medium text-primary"
              >
                Edit
              </Link>
            </div>

            {data.schedule.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-muted small mb-3">
                  No weekly working hours configured yet.
                </p>
                <Link
                  to="/doctor/schedules"
                  className="btn btn-outline-primary btn-sm rounded-3 px-3"
                >
                  Set Availability
                </Link>
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {scheduleByDay.map(({ dayIndex, shortLabel, slots }) => {
                  const isToday = dayIndex === todayIndex
                  const hasSlots = slots.length > 0

                  return (
                    <div
                      key={shortLabel}
                      className={`day-row d-flex align-items-center justify-content-between ${
                        hasSlots ? 'day-row-active' : 'day-row-off px-3'
                      }`}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <span
                          className={`day-badge ${
                            isToday ? 'text-primary' : hasSlots ? 'text-dark' : 'text-muted'
                          }`}
                        >
                          {shortLabel}
                        </span>
                        {isToday && (
                          <span
                            className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-semibold"
                            style={{ fontSize: '0.65rem' }}
                          >
                            Today
                          </span>
                        )}
                      </div>

                      <div className="text-end">
                        {hasSlots ? (
                          <span
                            className="fw-medium text-dark"
                            style={{ fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}
                          >
                            {slots
                              .map(
                                (s) =>
                                  `${s.startTime.substring(0, 5)} – ${s.endTime.substring(0, 5)}`
                              )
                              .join(', ')}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.78rem' }}>Unavailable</span>
                        )}
                      </div>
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