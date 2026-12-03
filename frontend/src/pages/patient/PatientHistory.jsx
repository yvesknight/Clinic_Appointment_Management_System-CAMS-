import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import StatusBadge from '../../components/shared/StatusBadge'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'

export default function PatientHistory() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    patientService.getAppointmentHistory()
      .then(r => setHistory(r.data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Appointment History</h4>

      {loading ? <LoadingSpinner /> : (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr><th>Doctor</th><th>Specialization</th><th>Service</th><th>Date</th><th>Status</th></tr>
              </thead>
              <tbody>
                {history.length === 0
                  ? <tr><td colSpan={5} className="text-center text-muted py-4">No appointment history.</td></tr>
                  : history.map(a => (
                      <tr key={a.appointmentId}>
                        <td>{a.doctorName}</td>
                        <td>{a.specialization}</td>
                        <td>{a.service}</td>
                        <td>{new Date(a.startAt).toLocaleDateString()}</td>
                        <td><StatusBadge status={a.status} /></td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
