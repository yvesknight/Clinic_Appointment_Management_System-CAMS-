import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import DoctorDetailsCard from '../../components/shared/DoctorDetailsCard'
import { superAdminService } from '../../services/superAdminService'

export default function SuperAdminDoctors() {
  const [doctors, setDoctors]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [msg, setMsg]           = useState({ type: '', text: '' })
  const [viewing, setViewing]   = useState(null)

  const load = () => {
    setLoading(true)
    superAdminService.getPendingDoctors()
      .then(r => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleApprove(id, name) {
    try {
      await superAdminService.approveDoctor(id)
      setMsg({ type: 'success', text: `Dr. ${name} has been approved.` })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Approval failed.' })
    }
  }

  async function handleDecline(id, name) {
    try {
      await superAdminService.declineDoctor(id)
      setMsg({ type: 'success', text: `Dr. ${name}'s registration has been declined.` })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Decline failed.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Doctor Approval Queue</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {loading
        ? <LoadingSpinner />
        : <div className="card border-0 shadow-sm">
            <div className="card-body p-0">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th><th>Email</th><th>Details</th>
                    <th>Request Sent</th><th>Registered</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.length === 0
                    ? <tr><td colSpan={6} className="text-center text-muted py-4">No pending approvals.</td></tr>
                    : doctors.map(d => (
                        <tr key={d.doctorId}>
                          <td className="fw-semibold">{d.fullName}</td>
                          <td>{d.email}</td>
                          <td>
                            <button className="btn btn-sm btn-outline-secondary"
                              onClick={() => setViewing(d)}>
                              <i className="bi bi-eye me-1" />View
                            </button>
                          </td>
                          <td>{d.approvalRequestSentAt ? new Date(d.approvalRequestSentAt).toLocaleDateString() : '—'}</td>
                          <td>{new Date(d.createdAt).toLocaleDateString()}</td>
                          <td className="text-nowrap">
                            <button className="btn btn-sm btn-success me-2"
                              onClick={() => handleApprove(d.doctorId, d.fullName)}>
                              <i className="bi bi-check-lg me-1" />Approve
                            </button>
                            <button className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDecline(d.doctorId, d.fullName)}>
                              <i className="bi bi-x-lg me-1" />Decline
                            </button>
                          </td>
                        </tr>
                      ))
                  }
                </tbody>
              </table>
            </div>
          </div>
      }

      <DoctorDetailsCard doctor={viewing} onClose={() => setViewing(null)} />
    </DashboardLayout>
  )
}
