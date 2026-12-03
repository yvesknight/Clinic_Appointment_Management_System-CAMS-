import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatCard from '../../components/shared/StatCard'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { doctorService } from '../../services/doctorService'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function DoctorDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    doctorService.getDashboard().then(r => setData(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <div className="mb-4">
        <h4 className="fw-bold mb-0">Welcome, Dr. {data.doctorName}</h4>
        <small className="text-muted">{new Date().toDateString()}</small>
      </div>

      <div className="row g-3 mb-4">
        {[
          { title: "Today's Appointments", value: data.todayAppointments,    icon: 'bi-calendar-day',      color: 'primary' },
          { title: 'This Week',            value: data.weekAppointments,     icon: 'bi-calendar-week',     color: 'info' },
          { title: 'Pending Confirmations',value: data.pendingConfirmations, icon: 'bi-hourglass-split',   color: 'warning' },
        ].map(c => (
          <div className="col-md-4" key={c.title}><StatCard {...c} /></div>
        ))}
      </div>

      <div className="row g-3">
        {/* Today's appointments */}
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Today's Appointments</div>
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr><th>Patient</th><th>Service</th><th>Time</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {data.todayAppointmentList.length === 0
                    ? <tr><td colSpan={4} className="text-center text-muted py-4">No appointments today.</td></tr>
                    : data.todayAppointmentList.map(a => (
                        <tr key={a.appointmentId}>
                          <td>{a.patientName}</td>
                          <td>{a.serviceName}</td>
                          <td>{new Date(a.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                          <td><StatusBadge status={a.status} /></td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Weekly schedule */}
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Weekly Schedule</div>
            <div className="card-body">
              {data.schedule.length === 0
                ? <p className="text-muted small mb-0">No schedule configured.</p>
                : data.schedule.map(s => (
                    <div key={s.scheduleId} className="d-flex justify-content-between align-items-center mb-2 py-1 border-bottom">
                      <span className="fw-semibold">{days[s.dayOfWeek]}</span>
                      <span className="text-muted small">
                        {s.startTime.substring(0,5)} – {s.endTime.substring(0,5)}
                      </span>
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
