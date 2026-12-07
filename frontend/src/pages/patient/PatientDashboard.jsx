import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

const splitDashboardStyles = `
  .surface-box {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
  }
  .metric-divider + .metric-divider {
    border-left: 1px solid #eef0f4;
  }
  @media (max-width: 767.98px) {
    .metric-divider + .metric-divider {
      border-left: none;
      border-top: 1px solid #eef0f4;
    }
  }
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .appt-row {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .appt-row:last-child {
    border-bottom: none;
  }
  .appt-row:hover {
    background-color: #f8fafc;
  }
  .doctor-dot {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background-color: #f1f5f9;
    color: #334155;
    font-weight: 600;
    font-size: 0.85rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .quick-link-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem 1rem;
    border-radius: 10px;
    color: #334155;
    text-decoration: none;
    font-size: 0.88rem;
    font-weight: 500;
    transition: all 0.15s ease;
  }
  .quick-link-item:hover {
    background-color: #f8fafc;
    color: #2563eb;
  }
  .btn-soft-cancel {
    background-color: transparent;
    color: #dc2626;
    border: 1px solid #fecaca;
    border-radius: 8px;
    font-size: 0.8rem;
    font-weight: 500;
    padding: 0.45rem 0.9rem;
    transition: all 0.15s ease;
  }
  .btn-soft-cancel:hover {
    background-color: #fef2f2;
    border-color: #dc2626;
  }
`

export default function PatientDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const load = () => {
    patientService
      .getDashboard()
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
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

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner />
      </DashboardLayout>
    )
  }

  const formattedToday = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <DashboardLayout>
      <style>{splitDashboardStyles}</style>

      {/* Top Minimal Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">{formattedToday}</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Welcome back, {data.fullName}
          </h4>
        </div>

        <Link
          to="/patient/find-doctors"
          className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium d-flex align-items-center gap-2"
        >
          <i className="bi bi-plus-lg" />
          <span>New Appointment</span>
        </Link>
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      {/* Two-Column Split Workspace */}
      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Unified Metrics Strip + Recent Activity List */}
        <div className="col-lg-8">
          {/* Single Divided Metrics Bar */}
          <div className="surface-box mb-4">
            <div className="row g-0">
              <div className="col-md-4 p-3 px-4 metric-divider">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-muted small">Upcoming</span>
                  <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary">
                    Active
                  </span>
                </div>
                <div className="fs-3 fw-bold text-dark mt-2">{data.upcomingCount}</div>
              </div>

              <div className="col-md-4 p-3 px-4 metric-divider">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-muted small">Completed</span>
                  <i className="bi bi-check2 text-success" />
                </div>
                <div className="fs-3 fw-bold text-dark mt-2">{data.completedCount}</div>
              </div>

              <div className="col-md-4 p-3 px-4 metric-divider">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-muted small">Cancelled</span>
                  <i className="bi bi-dash text-muted" />
                </div>
                <div className="fs-3 fw-bold text-dark mt-2">{data.cancelledCount}</div>
              </div>
            </div>
          </div>

          {/* Clean List Feed (Replaces Heavy Table) */}
          <div className="surface-box overflow-hidden">
            <div
              className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Recent Appointments</span>
              <Link
                to="/patient/appointments/history"
                className="text-decoration-none small text-muted fw-medium"
              >
                Full history <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>

            {data.recent.length === 0 ? (
              <div className="text-center py-5 px-3">
                <p className="text-muted small mb-2">No recent appointments found.</p>
                <Link to="/patient/find-doctors" className="small text-primary text-decoration-none fw-medium">
                  Browse available doctors
                </Link>
              </div>
            ) : (
              <div>
                {data.recent.map((a) => {
                  const initials = a.doctorName
                    ?.replace(/^Dr\.\s*/i, '')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase() || 'DR'

                  return (
                    <div
                      key={a.appointmentId}
                      className="appt-row d-flex align-items-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 overflow-hidden">
                        <div className="doctor-dot">{initials}</div>
                        <div className="overflow-hidden">
                          <div className="fw-semibold text-dark small text-truncate">
                            {a.doctorName}
                          </div>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.8rem' }}>
                            {a.service}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-3 flex-shrink-0">
                        <span className="text-muted small d-none sm-inline d-sm-inline">
                          {new Date(a.startAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <StatusBadge status={a.status} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Next Appointment Spotlight + Quick Navigation */}
        <div className="col-lg-4">
          {/* Next Appointment Spotlight */}
          <div className="surface-box p-4 mb-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <span className="micro-label">Up Next</span>
              {data.next && <StatusBadge status={data.next.status} />}
            </div>

            {data.next ? (
              <>
                <h6 className="fw-bold text-dark mb-1">{data.next.doctorName}</h6>
                <p className="text-muted small mb-3">
                  {data.next.specialization} · {data.next.service}
                </p>

                <div className="p-3 rounded-3 bg-light mb-3">
                  <div className="d-flex align-items-center gap-2 text-dark small fw-medium mb-1">
                    <i className="bi bi-calendar3 text-primary" />
                    <span>
                      {new Date(data.next.startAt).toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2 text-muted small">
                    <i className="bi bi-clock text-primary" />
                    <span>
                      {new Date(data.next.startAt).toLocaleTimeString([], {
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <Link
                    to="/patient/appointments"
                    className="btn btn-light btn-sm flex-grow-1 fw-medium text-dark border"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    className="btn-soft-cancel"
                    onClick={() => handleCancel(data.next.appointmentId)}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="py-3">
                <p className="text-muted small mb-3">
                  You have no upcoming appointments scheduled.
                </p>
                <Link
                  to="/patient/find-doctors"
                  className="btn btn-outline-primary btn-sm w-100 rounded-3 fw-medium"
                >
                  Find a Doctor
                </Link>
              </div>
            )}
          </div>

          {/* Quick Shortcuts */}
          <div className="surface-box p-3">
            <div className="micro-label px-3 pt-1 mb-2">Quick Actions</div>
            <div className="d-flex flex-column gap-1">
              <Link to="/patient/find-doctors" className="quick-link-item">
                <span>
                  <i className="bi bi-search me-2 text-muted" />
                  Search Specialists
                </span>
                <i className="bi bi-chevron-right small text-muted" />
              </Link>
              <Link to="/patient/appointments" className="quick-link-item">
                <span>
                  <i className="bi bi-calendar-check me-2 text-muted" />
                  Manage Appointments
                </span>
                <i className="bi bi-chevron-right small text-muted" />
              </Link>
              <Link to="/patient/profile" className="quick-link-item">
                <span>
                  <i className="bi bi-person me-2 text-muted" />
                  Update Profile
                </span>
                <i className="bi bi-chevron-right small text-muted" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}