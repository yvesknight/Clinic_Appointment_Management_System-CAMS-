import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatCard from '../../components/shared/StatCard'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { adminService } from '../../services/adminService'

export default function AdminDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminService.getDashboard()
      .then(r => setData(r.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 className="fw-bold mb-0">Admin Dashboard</h4>
          <small className="text-muted">{new Date().toDateString()}</small>
        </div>
      </div>

      {/* Stat cards */}
      <div className="row g-3 mb-4">
        {[
          { title: 'Total Patients',       value: data.totalPatients,       icon: 'bi-people-fill',       color: 'primary' },
          { title: "Today's Appointments", value: data.todaysAppointments,  icon: 'bi-calendar-check-fill', color: 'success' },
          { title: 'Active Doctors',       value: data.activeDoctors,       icon: 'bi-person-badge-fill', color: 'info' },
          { title: 'Pending Appointments', value: data.pendingAppointments, icon: 'bi-clock-fill',        color: 'warning' },
        ].map(c => (
          <div className="col-6 col-xl-3" key={c.title}>
            <StatCard {...c} />
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        {[
          { title: 'Completed This Week', value: data.completedThisWeek, icon: 'bi-check-circle-fill', color: 'success' },
          { title: 'Cancelled This Week', value: data.cancelledThisWeek, icon: 'bi-x-circle-fill',    color: 'danger' },
          { title: 'New Patients (7d)',   value: data.newPatientsThisWeek, icon: 'bi-person-plus-fill', color: 'primary' },
        ].map(c => (
          <div className="col-6 col-xl-4" key={c.title}>
            <StatCard {...c} />
          </div>
        ))}
      </div>

      <div className="row g-3">
        {/* Recent appointments */}
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">
              Recent Appointments
            </div>
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Patient</th><th>Doctor</th><th>Date</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAppointments.map(a => (
                    <tr key={a.appointmentId}>
                      <td>{a.patientName}</td>
                      <td>{a.doctorName}</td>
                      <td>{new Date(a.startAt).toLocaleDateString()}</td>
                      <td><StatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Pending doctor registrations */}
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">
              Pending Doctor Registrations
            </div>
            <div className="card-body">
              {data.pendingDoctorRegistrations.length === 0
                ? <p className="text-muted small mb-0">No pending registrations.</p>
                : data.pendingDoctorRegistrations.map(d => (
                    <div key={d.doctorId} className="d-flex align-items-center mb-3">
                      <div className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center me-3"
                        style={{ width: 40, height: 40 }}>
                        <i className="bi bi-person-badge text-primary" />
                      </div>
                      <div className="flex-grow-1">
                        <div className="fw-semibold small">{d.fullName}</div>
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{d.email}</div>
                      </div>
                    </div>
                  ))
              }
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
