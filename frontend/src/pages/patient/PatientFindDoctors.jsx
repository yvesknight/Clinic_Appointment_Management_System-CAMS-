import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'
import { resolveAssetUrl } from '../../services/api'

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
    cursor: pointer;
    transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
  }
  .doctor-card:hover {
    border-color: #cbd5e1;
    transform: translateY(-1px);
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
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
    overflow: hidden;
  }
  .doctor-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .doctor-modal-backdrop {
    position: fixed;
    inset: 0;
    background-color: rgba(10, 20, 25, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    z-index: 1050;
  }
  .doctor-modal {
    width: 100%;
    max-width: 480px;
    max-height: 90vh;
    overflow-y: auto;
    background: #ffffff;
    border-radius: 18px;
    box-shadow: 0 20px 48px rgba(15, 23, 42, 0.25);
  }
  .doctor-modal-photo {
    width: 96px;
    height: 96px;
    border-radius: 16px;
    object-fit: cover;
    flex-shrink: 0;
    background-color: #eff6ff;
  }
  .doctor-modal-avatar {
    width: 96px;
    height: 96px;
    border-radius: 16px;
    background-color: #eff6ff;
    color: #2563eb;
    font-weight: 700;
    font-size: 1.6rem;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .doctor-modal-section-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
    margin-bottom: 0.35rem;
  }
  .doctor-modal-section-body {
    font-size: 0.9rem;
    color: #334155;
    line-height: 1.55;
    white-space: pre-line;
  }
  .btn-cancel-outline {
    background-color: #ffffff;
    color: #475569;
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    font-size: 0.88rem;
    font-weight: 500;
    padding: 0.55rem 1rem;
    transition: background-color 0.15s ease;
  }
  .btn-cancel-outline:hover {
    background-color: #f8fafc;
    color: #0f172a;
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
  const [selectedDoctor, setSelectedDoctor] = useState(null)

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

  function goToBooking(doctorId) {
    navigate(`/patient/book?doctorId=${doctorId}`)
  }

  function getInitials(fullName) {
    return (
      fullName
        ?.split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'DR'
    )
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
            const initials = getInitials(d.fullName)

            return (
              <div key={d.doctorId} className="col-md-6 col-xl-4">
                <div
                  className="doctor-card h-100 d-flex flex-column justify-content-between"
                  onClick={() => setSelectedDoctor(d)}
                >
                  <div className="d-flex align-items-start gap-3 mb-4">
                    <div className="doctor-avatar">
                      {d.profilePicturePath ? (
                        <img src={resolveAssetUrl(d.profilePicturePath)} alt={`Dr. ${d.fullName}`} />
                      ) : (
                        initials
                      )}
                    </div>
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
                      onClick={(e) => {
                        e.stopPropagation()
                        goToBooking(d.doctorId)
                      }}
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

      {/* Doctor Details Modal */}
      {selectedDoctor && (
        <div
          className="doctor-modal-backdrop"
          onClick={() => setSelectedDoctor(null)}
        >
          <div
            className="doctor-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4">
              <div className="d-flex align-items-start gap-3 mb-4">
                {selectedDoctor.profilePicturePath ? (
                  <img
                    src={resolveAssetUrl(selectedDoctor.profilePicturePath)}
                    alt={`Dr. ${selectedDoctor.fullName}`}
                    className="doctor-modal-photo"
                  />
                ) : (
                  <div className="doctor-modal-avatar">
                    {getInitials(selectedDoctor.fullName)}
                  </div>
                )}

                <div className="overflow-hidden flex-grow-1">
                  <h5 className="fw-bold text-dark mb-1">
                    Dr. {selectedDoctor.fullName}
                  </h5>
                  <span className="spec-tag">
                    {selectedDoctor.specializationName ?? 'General Practice'}
                  </span>
                  <div className="text-muted mt-2" style={{ fontSize: '0.78rem' }}>
                    <i className="bi bi-dot text-success fs-5 align-middle" />
                    Accepting bookings
                  </div>
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-6">
                  <div className="doctor-modal-section-label">Experience</div>
                  <div className="doctor-modal-section-body">
                    {selectedDoctor.yearsOfExperience
                      ? `${selectedDoctor.yearsOfExperience} ${
                          selectedDoctor.yearsOfExperience === 1 ? 'year' : 'years'
                        }`
                      : 'Not specified'}
                  </div>
                </div>
                <div className="col-6">
                  <div className="doctor-modal-section-label">Qualifications</div>
                  <div className="doctor-modal-section-body">
                    {selectedDoctor.qualifications || 'Not specified'}
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <div className="doctor-modal-section-label">About</div>
                <div className="doctor-modal-section-body">
                  {selectedDoctor.biography || 'This doctor has not added a biography yet.'}
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn-cancel-outline flex-grow-1"
                  onClick={() => setSelectedDoctor(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-book-minimal flex-grow-1"
                  onClick={() => goToBooking(selectedDoctor.doctorId)}
                >
                  Book <i className="bi bi-arrow-right ms-1" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}