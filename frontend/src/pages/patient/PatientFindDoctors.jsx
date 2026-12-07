import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'

const findDoctorsStyles = `
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .search-bar-shell {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 12px;
    padding: 0.4rem;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .search-bar-shell:focus-within {
    border-color: #cbd5e1;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  }
  .search-input-clean {
    border: none !important;
    box-shadow: none !important;
    font-size: 0.9rem;
    color: #0f172a;
    background: transparent;
  }
  .search-input-clean::placeholder {
    color: #94a3b8;
  }
  .spec-pill {
    border: 1px solid #eef0f4;
    background: #ffffff;
    color: #475569;
    font-size: 0.8rem;
    font-weight: 500;
    padding: 0.35rem 0.85rem;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .spec-pill:hover {
    background: #f8fafc;
    color: #0f172a;
  }
  .spec-pill.active {
    background: #eff6ff;
    border-color: #bfdbfe;
    color: #2563eb;
    font-weight: 600;
  }
  .doctor-card {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
    padding: 1.25rem;
    transition: border-color 0.15s ease, transform 0.15s ease;
  }
  .doctor-card:hover {
    border-color: #cbd5e1;
    transform: translateY(-1px);
  }
  .doctor-avatar {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 600;
    font-size: 0.95rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .spec-tag {
    display: inline-block;
    font-size: 0.75rem;
    font-weight: 500;
    color: #64748b;
    background: #f8fafc;
    border: 1px solid #f1f5f9;
    padding: 0.2rem 0.6rem;
    border-radius: 6px;
  }
  .btn-book-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 9px;
    font-size: 0.82rem;
    font-weight: 500;
    padding: 0.5rem 0.9rem;
    transition: background-color 0.15s ease;
  }
  .btn-book-minimal:hover {
    background-color: #2563eb;
    color: #ffffff;
  }
`

export default function PatientFindDoctors() {
  const navigate = useNavigate()
  const [doctors, setDoctors]       = useState([])
  const [specializations, setSpecs] = useState([])
  const [search, setSearch]         = useState('')
  const [specId, setSpecId]         = useState('')
  const [loading, setLoading]       = useState(false)

  useEffect(() => {
    catalogService.getSpecializations().then((r) => setSpecs(r.data))
    load('', '')
  }, []) // eslint-disable-line

  function load(overrideSearch = search, overrideSpecId = specId) {
    setLoading(true)
    patientService
      .findDoctors({
        search: overrideSearch || undefined,
        specializationId: overrideSpecId || undefined,
      })
      .then((r) => setDoctors(r.data))
      .finally(() => setLoading(false))
  }

  function handleSpecSelect(newSpecId) {
    setSpecId(newSpecId)
    load(search, newSpecId)
  }

  function handleReset() {
    setSearch('')
    setSpecId('')
    load('', '')
  }

  return (
    <DashboardLayout>
      <style>{findDoctorsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-2 mb-4">
        <div>
          <div className="micro-label mb-1">Directory</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Find a Doctor
          </h4>
        </div>

        {!loading && (
          <span className="text-muted small">
            {doctors.length} {doctors.length === 1 ? 'specialist' : 'specialists'} available
          </span>
        )}
      </div>

      {/* Integrated Search Input */}
      <div className="search-bar-shell d-flex align-items-center gap-2 mb-3">
        <i className="bi bi-search text-muted ms-3" />
        <input
          type="text"
          className="form-control search-input-clean"
          placeholder="Search doctor by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load()}
        />
        {search && (
          <button
            type="button"
            className="btn btn-sm btn-link text-muted text-decoration-none px-2"
            onClick={() => {
              setSearch('')
              load('', specId)
            }}
          >
            Clear
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary btn-sm px-3 py-2 rounded-3 fw-medium flex-shrink-0"
          onClick={() => load()}
        >
          Search
        </button>
      </div>

      {/* Specialization Filter Pills */}
      {specializations.length > 0 && (
        <div className="d-flex align-items-center flex-wrap gap-2 mb-4">
          <button
            type="button"
            className={`spec-pill ${specId === '' ? 'active' : ''}`}
            onClick={() => handleSpecSelect('')}
          >
            All Specialties
          </button>
          {specializations.map((s) => (
            <button
              type="button"
              key={s.specializationId}
              className={`spec-pill ${String(specId) === String(s.specializationId) ? 'active' : ''}`}
              onClick={() => handleSpecSelect(String(s.specializationId))}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <LoadingSpinner />
      ) : doctors.length === 0 ? (
        <div
          className="text-center py-5 bg-white rounded-4"
          style={{ border: '1px solid #eef0f4' }}
        >
          <div className="text-muted mb-2">
            <i className="bi bi-search fs-4" />
          </div>
          <div className="fw-semibold text-dark small mb-1">No matching doctors</div>
          <p className="text-muted small mb-3">
            Try adjusting your search name or clearing the specialty filter.
          </p>
          {(search || specId) && (
            <button
              type="button"
              className="btn btn-light btn-sm border rounded-3 px-3"
              onClick={handleReset}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="row g-3">
          {doctors.map((d) => {
            const initials =
              d.fullName
                ?.split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'DR'

            return (
              <div key={d.doctorId} className="col-md-6 col-xl-4">
                <div className="doctor-card h-100 d-flex flex-column justify-content-between">
                  <div className="d-flex align-items-start gap-3 mb-4">
                    <div className="doctor-avatar">{initials}</div>
                    <div className="overflow-hidden">
                      <h6 className="fw-bold text-dark mb-1 text-truncate">
                        Dr. {d.fullName}
                      </h6>
                      <span className="spec-tag">
                        {d.specializationName ?? 'General Practice'}
                      </span>
                    </div>
                  </div>

                  <div
                    className="pt-3 d-flex align-items-center justify-content-between"
                    style={{ borderTop: '1px solid #f1f5f9' }}
                  >
                    <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                      <i className="bi bi-dot text-success fs-5 align-middle" />
                      Accepting bookings
                    </span>
                    <button
                      type="button"
                      className="btn-book-minimal"
                      onClick={() => navigate(`/patient/book?doctorId=${d.doctorId}`)}
                    >
                      Book <i className="bi bi-arrow-right ms-1" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </DashboardLayout>
  )
}