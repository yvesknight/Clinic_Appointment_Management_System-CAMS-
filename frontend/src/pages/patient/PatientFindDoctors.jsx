// import LoadingSpinner from '../../components/shared/LoadingSpinner'
// removed. Skeleton cards (below) replace the spinner, so the import
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../components/shared/DashboardLayout'
import { patientService } from '../../services/patientService'
import { catalogService } from '../../services/catalogService'


// First letters of the first two words: "Cam Jones" → "CJ".
function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('')
}

// A fixed colour per doctor, so avatars are easy to tell apart and never change
// between renders. All colours have enough contrast with white text.
const AVATAR_COLORS = ['#0d6efd', '#6f42c1', '#d63384', '#198754', '#c9511a', '#0a7a94']
function avatarColor(id) {
  return AVATAR_COLORS[Math.abs(Number(id) || 0) % AVATAR_COLORS.length]
}

// NEW: the avatar is its own component so it can remember a failed image load.
// ORIGINAL: a grey-blue circle with the same person icon for every doctor.
// CHANGED: shows the doctor's photo when there is one, otherwise coloured initials.
function DoctorAvatar({ doctor }) {
  const [imageFailed, setImageFailed] = useState(false)
  const size = 56 // ORIGINAL was 52; slightly larger so initials stay readable

  // NOTE: 'profilePicturePath' is my guess at the field name. Check the API
  // response in the browser's Network tab (F12) and rename it if needed.
  if (doctor.profilePicturePath && !imageFailed) {
    return (
      <img
        src={doctor.profilePicturePath}
        alt=""
        className="rounded-circle flex-shrink-0"
        style={{ width: size, height: size, objectFit: 'cover' }}
        // If the file is missing on the server, fall back to initials instead of a broken image.
        onError={() => setImageFailed(true)}
      />
    )
  }

  return (
    <div
      className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 text-white fw-semibold"
      style={{ width: size, height: size, background: avatarColor(doctor.doctorId) }}
      aria-hidden="true"
    >
      {getInitials(doctor.fullName)}
    </div>
  )
}

// NEW: placeholder card shown while loading.
// ORIGINAL: <LoadingSpinner /> (a spinner alone, which makes the page jump when results arrive).
// CHANGED: grey cards with the same size as real ones, so the layout stays still.
function DoctorSkeleton() {
  return (
    <div className="col-md-6 col-xl-4" aria-hidden="true">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body d-flex gap-3">
          <div className="fd-skeleton rounded-circle flex-shrink-0" style={{ width: 56, height: 56 }} />
          <div className="flex-grow-1">
            <div className="fd-skeleton mb-2" style={{ height: 16, width: '70%' }} />
            <div className="fd-skeleton mb-3" style={{ height: 12, width: '40%' }} />
            <div className="fd-skeleton" style={{ height: 30, width: 140 }} />
          </div>
        </div>
      </div>
    </div>
  )
}

// NEW: the only custom CSS, kept inside this file so no shared stylesheet changes.
// The shimmer animation stops for people who turned on "reduce motion" in their system.
// You can move this into your global CSS file later if your team prefers.
const styles = `
  .fd-skeleton {
    background: linear-gradient(90deg, #e9ecef 25%, #f4f5f6 37%, #e9ecef 63%);
    background-size: 400% 100%;
    animation: fd-shimmer 1.4s ease infinite;
    border-radius: .375rem;
  }
  @keyframes fd-shimmer {
    0%   { background-position: 100% 50%; }
    100% { background-position: 0 50%; }
  }
  @media (prefers-reduced-motion: reduce) {
    .fd-skeleton { animation: none; }
  }
`

export default function PatientFindDoctors() {
  const navigate = useNavigate()
  const [doctors, setDoctors]           = useState([])
  const [specializations, setSpecs]     = useState([])
  const [search, setSearch]             = useState('')
  const [specId, setSpecId]             = useState('')
 
  // starts as true. With false, the page flashed "No doctors found"
  // for a moment before the first request began.
  const [loading, setLoading]       = useState(true)
  // message to show when the request fails.
  const [error, setError]           = useState('')
  // counts requests, so only the newest one is allowed to update the page.
  const requestId = useRef(0)

  // The doctors load in the effect below, which also handles searching.
  useEffect(() => {
    catalogService
      .getSpecializations()
      .then(r => setSpecs(r.data))
      // if this fails, the filter simply shows only "All specializations"
      // instead of crashing with an unhandled error.
      .catch(() => {})
  }, [])

    function load(filters = { search, specId }) {
    const id = ++requestId.current // NEW: this request's number
    setLoading(true)
    setError('')
    patientService
      .findDoctors({
        // trim() so a search of only spaces counts as empty.
        search: filters.search.trim() || undefined,
        specializationId: filters.specId || undefined,
      })
      // ignore the answer if a newer request has started since.
      .then(r => { if (id === requestId.current) setDoctors(r.data) })
      // show an error instead of a misleading "No doctors found".
      .catch(() => {
        if (id === requestId.current) {
          setError('Doctors could not be loaded. Check your connection and try again.')
        }
      })
      .finally(() => { if (id === requestId.current) setLoading(false) })
  }

  // search as you type. It waits 350 ms after the last keystroke so the API
  // is not called on every letter. Changing the specialization searches at once.
  // This also performs the first load when the page opens.
  // the user had to click Search or press Enter for every change.
  useEffect(() => {
    const timer = setTimeout(() => load({ search, specId }), search ? 350 : 0)
    return () => clearTimeout(timer)
  }, [search, specId]) // eslint-disable-line

  // reset both filters in one click.
  function clearFilters() {
    setSearch('')
    setSpecId('')
  }

  const hasFilters = search !== '' || specId !== ''

  return (
    <DashboardLayout>
      {/* the styles from above */}
      <style>{styles}</style>

      {/* <h4 className="fw-bold mb-4">Find a Doctor</h4> */}
      {/* added a one-line explanation under the title so new patients know what to do. */}
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Find a Doctor</h4>
        <p className="text-muted mb-0">Search by name or choose a specialization, then book an appointment.</p>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-2 align-items-center">
            {/*  col-md-5 with a plain input and an onKeyDown handler for Enter */}
            {/*  wider column, a search icon, and an aria-label (a placeholder alone is not read by screen readers). */}
            {/* The Enter handler is gone because typing already searches. */}
            <div className="col-md-6">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search text-muted" aria-hidden="true" />
                </span>
                <input
                  className="form-control"
                  placeholder="Search by name…"
                  aria-label="Search doctors by name"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/*  col-md-4; onChange only stored the value, and the user then had to click Search */}
            {/*  aria-label added; the search now runs through the effect above. */}
            <div className="col-md-4">
              <select
                className="form-select"
                aria-label="Filter by specialization"
                value={specId}
                onChange={e => setSpecId(e.target.value)}
              >
                <option value="">All specializations</option>
                {specializations.map(s => (
                  <option key={s.specializationId} value={s.specializationId}>{s.name}</option>
                ))}
              </select>
            </div>

            {/*  col-md-3 with a full-width blue Search button */}
            {/*  Clear filters replaces it. It is disabled (not hidden) when there is nothing to clear, so the layout never jumps. */}
            {/* Want the Search button back? Add: <button className="btn btn-primary" onClick={() => load()}>Search</button> */}
            <div className="col-md-2">
              <button
                className="btn btn-outline-secondary w-100"
                onClick={clearFilters}
                disabled={!hasFilters}
              >
                Clear filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {/*  error message with a Retry button. */}
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{error}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={() => load()}>Try again</button>
        </div>
      )}

      {/*  result count. aria-live lets screen readers announce it when it changes. */}
      {!loading && !error && (
        <p className="text-muted small mb-3" aria-live="polite">
          {doctors.length} {doctors.length === 1 ? 'doctor' : 'doctors'} found
        </p>
      )}

      {/*  {loading ? <LoadingSpinner /> : ( ... )} */}
      {/*  three skeleton cards while loading, and nothing at all when there is an error (the alert above explains it). */}
      {loading ? (
        <div className="row g-3">
          {[0, 1, 2].map(i => <DoctorSkeleton key={i} />)}
        </div>
      ) : !error && (
        <div className="row g-3">
          {doctors.length === 0 ? (
            //  <p className="text-muted text-center py-5">No doctors found.</p>
            //  an icon and a hint on what to do next.
            <div className="col-12 text-center text-muted py-5">
              <i className="bi bi-person-x fs-1 d-block mb-2" aria-hidden="true" />
              <p className="mb-2">No doctors match your search.</p>
              {hasFilters && (
                <button className="btn btn-outline-primary btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          ) : doctors.map(d => (
            <div key={d.doctorId} className="col-md-6 col-xl-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body d-flex gap-3">
                  {/*  a circle with the same person icon for every doctor */}
                  {/* photo or coloured initials. */}
                  <DoctorAvatar doctor={d} />

                  <div className="flex-grow-1">
                    <h6 className="fw-bold mb-1">Dr. {d.fullName}</h6>

                    {/*  <small className="text-muted">{d.specializationName ?? 'General'}</small> */}
                    {/* a pill badge, so the specialization stands out from the name. */}
                    <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium">
                      {d.specializationName ?? 'General'}
                    </span>

                    {/* experience, shown only when the API returns a value above 0. */}
                    {/* 'yearsOfExperience' is my guess at the field name; check the Network tab. */}
                    {d.yearsOfExperience > 0 && (
                      <small className="text-muted d-block mt-1">
                        <i className="bi bi-award me-1" aria-hidden="true" />
                        {d.yearsOfExperience} {d.yearsOfExperience === 1 ? 'year' : 'years'} of experience
                      </small>
                    )}

                    {/* <div className="mt-2"> with one small button, no icon */}
                    {/*  more space above the button, plus an icon. The text stays "Book Appointment" to match the rest of the app. */}
                    <div className="mt-3 d-flex gap-2">
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => navigate(`/patient/book?doctorId=${d.doctorId}`)}
                      >
                        <i className="bi bi-calendar-plus me-1" aria-hidden="true" />
                        Book Appointment
                      </button>

                      {/* OPTIONAL: a profile button. Only enable it once your team has a doctor details page and a route for it. */}
                      {/* <button className="btn btn-sm btn-outline-secondary" onClick={() => navigate(`/patient/doctors/${d.doctorId}`)}>View profile</button> */}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}