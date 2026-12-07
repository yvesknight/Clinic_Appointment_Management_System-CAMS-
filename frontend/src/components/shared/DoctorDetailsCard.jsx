import { resolveAssetUrl } from '../../services/api'

function isImage(path) {
  return /\.(png|jpe?g)$/i.test(path ?? '')
}

export default function DoctorDetailsCard({ doctor, onClose }) {
  if (!doctor) return null

  return (
    <div className="card-overlay-backdrop" onClick={onClose}>
      <div
        className="card-overlay card border-0 shadow-lg"
        onClick={e => e.stopPropagation()}
      >
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <h5 className="fw-bold mb-0">Registration Details</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onClose}
            />
          </div>

          {doctor.profilePicturePath && (
            <img
              src={resolveAssetUrl(doctor.profilePicturePath)}
              alt={`${doctor.fullName}'s profile`}
              className="rounded-circle mb-3"
              style={{ width: 80, height: 80, objectFit: 'cover' }}
            />
          )}

          <dl className="row mb-0">
            <dt className="col-5 text-muted">Name</dt>
            <dd className="col-7">{doctor.fullName}</dd>

            <dt className="col-5 text-muted">Email</dt>
            <dd className="col-7">{doctor.email}</dd>

            <dt className="col-5 text-muted">Phone</dt>
            <dd className="col-7">{doctor.phoneNumber ?? '—'}</dd>

            <dt className="col-5 text-muted">Specialization</dt>
            <dd className="col-7">{doctor.specializationName ?? '—'}</dd>

            <dt className="col-5 text-muted">License Number</dt>
            <dd className="col-7">{doctor.licenseNumber ?? '—'}</dd>

            <dt className="col-5 text-muted">Qualifications</dt>
            <dd className="col-7">{doctor.qualifications ?? '—'}</dd>

            <dt className="col-5 text-muted">Years of Experience</dt>
            <dd className="col-7">{doctor.yearsOfExperience ?? '—'}</dd>

            <dt className="col-5 text-muted">Biography</dt>
            <dd className="col-7">{doctor.biography ?? '—'}</dd>

            <dt className="col-5 text-muted">Registered</dt>
            <dd className="col-7">{new Date(doctor.createdAt).toLocaleDateString()}</dd>
          </dl>

          <hr />

          <h6 className="fw-semibold">Certificate</h6>
          {doctor.certificatePath ? (
            <>
              {isImage(doctor.certificatePath) && (
                <img
                  src={resolveAssetUrl(doctor.certificatePath)}
                  alt="Doctor's certificate"
                  className="img-fluid rounded border mb-2"
                />
              )}
              <a
                href={resolveAssetUrl(doctor.certificatePath)}
                download
                className="btn btn-sm btn-outline-primary d-block"
              >
                <i className="bi bi-download me-1" />Download Certificate
              </a>
            </>
          ) : (
            <p className="text-muted mb-0">No certificate was uploaded.</p>
          )}

          <button
            type="button"
            className="btn btn-secondary w-100 mt-4"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
