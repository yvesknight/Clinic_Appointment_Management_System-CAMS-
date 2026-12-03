import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'

export default function PatientFindDoctors() {
  const navigate = useNavigate()
  const [doctors, setDoctors]           = useState([])
  const [specializations, setSpecs]     = useState([])
  const [search, setSearch]             = useState('')
  const [specId, setSpecId]             = useState('')
  const [loading, setLoading]           = useState(false)

  useEffect(() => {
    catalogService.getSpecializations().then(r => setSpecs(r.data))
    load()
  }, []) // eslint-disable-line

  function load() {
    setLoading(true)
    patientService.findDoctors({ search: search || undefined, specializationId: specId || undefined })
      .then(r => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Find a Doctor</h4>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2">
            <div className="col-md-5">
              <input className="form-control" placeholder="Search by name…"
                value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && load()} />
            </div>
            <div className="col-md-4">
              <select className="form-select" value={specId} onChange={e => setSpecId(e.target.value)}>
                <option value="">All specializations</option>
                {specializations.map(s => (
                  <option key={s.specializationId} value={s.specializationId}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <button className="btn btn-primary w-100" onClick={load}>Search</button>
            </div>
          </div>
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="row g-3">
          {doctors.length === 0
            ? <p className="text-muted text-center py-5">No doctors found.</p>
            : doctors.map(d => (
                <div key={d.doctorId} className="col-md-6 col-xl-4">
                  <div className="card border-0 shadow-sm h-100">
                    <div className="card-body d-flex gap-3">
                      <div className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{ width: 52, height: 52 }}>
                        <i className="bi bi-person-badge fs-4 text-primary" />
                      </div>
                      <div className="flex-grow-1">
                        <h6 className="fw-bold mb-0">Dr. {d.fullName}</h6>
                        <small className="text-muted">{d.specializationName ?? 'General'}</small>
                        <div className="mt-2">
                          <button className="btn btn-sm btn-primary"
                            onClick={() => navigate(`/patient/book?doctorId=${d.doctorId}`)}>
                            Book Appointment
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
          }
        </div>
      )}
    </DashboardLayout>
  )
}
