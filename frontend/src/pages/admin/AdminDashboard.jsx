import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { adminService } from '../../services/adminService'

const adminDashboardStyles = `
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
    flex-shrink: 0;
  }
  .pulse-divider + .pulse-divider {
    border-left: 1px solid #eef0f4;
  }
  @media (max-width: 767.98px) {
    .pulse-divider + .pulse-divider {
      border-left: none;
      border-top: 1px solid #eef0f4;
    }
  }
  .admin-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.8rem 1.25rem;
  }
  .admin-table td {
    padding: 0.9rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.88rem;
    color: #334155;
  }
  .admin-table tbody tr:last-child td {
    border-bottom: none;
  }
  .admin-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .reg-row {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .reg-row:last-child {
    border-bottom: none;
  }
  .reg-row:hover {
    background-color: #f8fafc;
  }
  .doc-initials {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 0.82rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
`

export default function AdminDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService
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

  const formattedToday = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const primaryKpis = [
    {
      label: 'Total Patients',
      value: data.totalPatients,
      icon: 'bi-people',
      iconBg: 'bg-primary bg-opacity-10 text-primary',
    },
    {
      label: "Today's Appointments",
      value: data.todaysAppointments,
      icon: 'bi-calendar-check',
      iconBg: 'bg-success bg-opacity-10 text-success',
    },
    {
      label: 'Active Doctors',
      value: data.activeDoctors,
      icon: 'bi-person-badge',
      iconBg: 'bg-info bg-opacity-10 text-info',
    },
    {
      label: 'Pending Appointments',
      value: data.pendingAppointments,
      icon: 'bi-hourglass-split',
      iconBg: 'bg-warning bg-opacity-10 text-warning',
    },
  ]

  return (
    <DashboardLayout>
      <style>{adminDashboardStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">{formattedToday}</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Admin Overview
          </h4>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Link
            to="/admin/reports"
            className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-dark fw-medium d-flex align-items-center gap-2"
          >
            <i className="bi bi-bar-chart-line text-muted" />
            <span>Reports</span>
          </Link>
          <Link
            to="/admin/doctors"
            className="btn btn-dark btn-sm px-3 py-2 rounded-3 fw-medium d-flex align-items-center gap-2"
          >
            <i className="bi bi-person-badge" />
            <span>Manage Doctors</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Row (4 Cards) */}
      <div className="row g-3 mb-3">
        {primaryKpis.map(({ label, value, icon, iconBg }) => (
          <div className="col-sm-6 col-xl-3" key={label}>
            <div className="kpi-card d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small fw-medium mb-1">{label}</div>
                <div className="fs-3 fw-bold text-dark lh-1">{value}</div>
              </div>
              <div className={`kpi-icon-pill ${iconBg}`}>
                <i className={`bi ${icon}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 7-Day Activity Pulse (Unified Divided Bar) */}
      <div className="surface-box mb-4">
        <div className="row g-0">
          <div className="col-md-4 px-4 py-3 pulse-divider d-flex align-items-center justify-content-between">
            <div>
              <div className="micro-label mb-1">Completed (7d)</div>
              <div className="fs-5 fw-bold text-dark">{data.completedThisWeek}</div>
            </div>
            <span className="badge rounded-pill bg-success bg-opacity-10 text-success fw-medium">
              <i className="bi bi-check2 me-1" />
              This week
            </span>
          </div>

          <div className="col-md-4 px-4 py-3 pulse-divider d-flex align-items-center justify-content-between">
            <div>
              <div className="micro-label mb-1">Cancelled (7d)</div>
              <div className="fs-5 fw-bold text-dark">{data.cancelledThisWeek}</div>
            </div>
            <span className="badge rounded-pill bg-danger bg-opacity-10 text-danger fw-medium">
              <i className="bi bi-x me-1" />
              This week
            </span>
          </div>

          <div className="col-md-4 px-4 py-3 pulse-divider d-flex align-items-center justify-content-between">
            <div>
              <div className="micro-label mb-1">New Patients (7d)</div>
              <div className="fs-5 fw-bold text-dark">{data.newPatientsThisWeek}</div>
            </div>
            <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium">
              <i className="bi bi-plus me-1" />
              Growth
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Appointments + Pending Doctor Registrations */}
      <div className="row g-4 align-items-start">
        {/* Recent Appointments Table */}
        <div className="col-lg-7">
          <div className="surface-box overflow-hidden">
            <div
              className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">Recent Appointments</span>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                Latest activity
              </span>
            </div>

            <div className="table-responsive">
              <table className="table admin-table mb-0">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th className="text-end">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-muted py-5">
                        No recent appointments found.
                      </td>
                    </tr>
                  ) : (
                    data.recentAppointments.map((a) => {
                      const dateObj = new Date(a.startAt)
                      return (
                        <tr key={a.appointmentId}>
                          <td className="fw-semibold text-dark">{a.patientName}</td>
                          <td className="text-muted">{a.doctorName}</td>
                          <td>
                            <div className="text-dark small fw-medium">
                              {dateObj.toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                              {dateObj.toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </td>
                          <td className="text-end">
                            <StatusBadge status={a.status} />
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pending Doctor Registrations Queue */}
        <div className="col-lg-5">
          <div className="surface-box overflow-hidden">
            <div
              className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom"
              style={{ borderColor: '#eef0f4' }}
            >
              <div className="d-flex align-items-center gap-2">
                <span className="fw-semibold text-dark small">
                  Pending Doctor Registrations
                </span>
                {data.pendingDoctorRegistrations.length > 0 && (
                  <span className="badge rounded-pill bg-warning bg-opacity-10 text-warning fw-semibold">
                    {data.pendingDoctorRegistrations.length}
                  </span>
                )}
              </div>
              <Link
                to="/admin/doctors"
                className="text-decoration-none small fw-medium text-primary"
              >
                View all
              </Link>
            </div>

            {data.pendingDoctorRegistrations.length === 0 ? (
              <div className="text-center py-5 px-3">
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-muted mb-2"
                  style={{ width: 42, height: 42 }}
                >
                  <i className="bi bi-check2-circle fs-5" />
                </div>
                <div className="fw-semibold text-dark small mb-1">All caught up</div>
                <p className="text-muted small mb-0">
                  No pending doctor registrations awaiting review.
                </p>
              </div>
            ) : (
              <div>
                {data.pendingDoctorRegistrations.map((d) => {
                  const initials =
                    d.fullName
                      ?.split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || 'DR'

                  return (
                    <div
                      key={d.doctorId}
                      className="reg-row d-flex align-items-center justify-content-between gap-3"
                    >
                      <div className="d-flex align-items-center gap-3 overflow-hidden">
                        <div className="doc-initials">{initials}</div>
                        <div className="overflow-hidden">
                          <div className="fw-semibold text-dark small text-truncate">
                            Dr. {d.fullName}
                          </div>
                          <div
                            className="text-muted text-truncate"
                            style={{ fontSize: '0.78rem' }}
                          >
                            {d.email}
                          </div>
                        </div>
                      </div>

                      <Link
                        to="/admin/doctors"
                        className="btn btn-light btn-sm border rounded-3 px-2 py-1 text-muted flex-shrink-0"
                        title="Review in Doctors directory"
                      >
                        <i className="bi bi-chevron-right" style={{ fontSize: '0.78rem' }} />
                      </Link>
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