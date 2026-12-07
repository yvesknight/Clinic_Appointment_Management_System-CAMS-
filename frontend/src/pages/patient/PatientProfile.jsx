import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { patientService } from '../../services/patientService'

// ─── helpers ─────────────────────────────────────────────────────────────────

// "Drew Jones" becomes "DJ", for the avatar in the header.
function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('')
}

// The phone number is optional. When it is filled in, it may contain digits, spaces,
// "+", "-" and brackets, with between 7 and 15 digits. The rule is deliberately loose,
// so numbers from any country are accepted; it only catches obvious typing mistakes.
function isValidPhone(value) {
  const text = value.trim()
  if (text === '') return true
  if (!/^\+?[\d\s()-]+$/.test(text)) return false
  const digits = text.replace(/\D/g, '').length
  return digits >= 7 && digits <= 15
}

// Removes spaces at the start and end of each value, so " Drew " and "Drew" count as the same
// when checking for changes, and no stray spaces are saved.
function clean(values) {
  return {
    fullName:    values.fullName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    address:     values.address.trim(),
  }
}

const EMPTY_FORM = { fullName: '', phoneNumber: '', address: '' }

// Maximum lengths, matching the database columns (FullName 300, PhoneNumber 60, Address 300).
const MAX_NAME = 300
const MAX_PHONE = 60
const MAX_ADDRESS = 300

export default function PatientProfile() {
  const [profile, setProfile] = useState(null)
  // What the patient is typing.
  const [form, setForm]       = useState(EMPTY_FORM)
  // What is currently stored on the server. Comparing the two tells us whether anything changed.
  const [saved, setSaved]     = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  // Message shown when the profile could not be loaded.
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving]   = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })
  // Error messages appear only after the patient has visited a field, so an untouched
  // form does not open with red warnings.
  const [touched, setTouched] = useState({ fullName: false, phoneNumber: false })

  // Without error handling, a failed request left `profile` empty and the page crashed
  // (a blank screen) when it tried to read profile.email. A failure now shows a message
  // with a retry button instead.
  function load() {
    setLoading(true)
    setLoadError('')
    return patientService
      .getProfile()
      .then(r => {
        if (!r.data) {
          setLoadError('Your profile is not available right now.')
          return
        }
        const values = {
          fullName:    r.data.fullName    ?? '',
          phoneNumber: r.data.phoneNumber ?? '',
          address:     r.data.address     ?? '',
        }
        setProfile(r.data)
        setForm(values)
        setSaved(values)
      })
      .catch(err => {
        // The status number (401, 500, ...) helps whoever has to fix it.
        setLoadError(
          err.response
            ? `Your profile could not be loaded (error ${err.response.status}).`
            : 'Could not reach the server. Check your connection and try again.'
        )
      })
      .finally(() => setLoading(false))
  }

  // Calls load inside a function, which is the usual pattern and keeps working
  // if load ever returns a value (React expects an effect to return nothing or a cleanup).
  useEffect(() => { load() }, []) // eslint-disable-line

  // ─── worked out from the form, once per render ───
  const current = clean(form)
  const stored  = clean(saved)
  // True when at least one field differs from what is stored.
  const dirty = current.fullName !== stored.fullName
    || current.phoneNumber !== stored.phoneNumber
    || current.address !== stored.address
  const nameError  = current.fullName === ''
  const phoneError = !isValidPhone(form.phoneNumber)
  // Save is possible only when something changed, the form is valid, and no save is running.
  const canSave = dirty && !nameError && !phoneError && !saving

  // If the patient has unsaved changes and closes or reloads the tab, the browser asks first.
  // (This does not cover clicking a link inside the app.)
  useEffect(() => {
    if (!dirty) return
    const warn = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // One handler for all three fields, using each field's name attribute.
  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function touch(field) {
    setTouched(prev => ({ ...prev, [field]: true }))
  }

  // Puts the form back to what is stored.
  function handleDiscard() {
    setForm(saved)
    setTouched({ fullName: false, phoneNumber: false })
    setMsg({ type: '', text: '' })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    // Show any errors, even on fields the patient never visited.
    setTouched({ fullName: true, phoneNumber: true })
    if (nameError || phoneError || !dirty) return

    setSaving(true)
    try {
      // The cleaned values are saved, not the raw ones with extra spaces.
      const values = clean(form)
      await patientService.updateProfile(values)
      // The stored copy now matches the form, so "unsaved changes" resets.
      setForm(values)
      setSaved(values)
      setMsg({ type: 'success', text: 'Profile updated.' })
    } catch (err) {
      // A different message when the server could not be reached at all.
      setMsg({
        type: 'danger',
        text: err.response
          ? (err.response.data?.error ?? 'Update failed. Please try again.')
          : 'Could not reach the server. Check your connection and try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">My Profile</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      {loadError || !profile ? (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" role="alert">
          <span>{loadError || 'Your profile is not available right now.'}</span>
          <button className="btn btn-sm btn-outline-danger" onClick={load}>Try again</button>
        </div>
      ) : (
        <div className="card border-0 shadow-sm" style={{ maxWidth: 640 }}>
          <div className="card-body">

            {/* A header with the patient's initials, name and email. It shows the SAVED name,
                so it updates after saving rather than on every keystroke. */}
            <div className="d-flex align-items-center gap-3 mb-4 pb-4 border-bottom">
              <div
                className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 fs-4 fw-semibold"
                style={{ width: 64, height: 64 }}
                aria-hidden="true"
              >
                {getInitials(saved.fullName) || (profile.email ?? '?')[0].toUpperCase()}
              </div>
              <div>
                <div className="fw-bold fs-5">{saved.fullName || 'Your name'}</div>
                <div className="text-muted small">{profile.email}</div>
              </div>
            </div>

            {/* The email field now has a lock icon and an explanation, so it is clear why it cannot be edited.
                The label is linked to its field with htmlFor/id (clicking the label focuses the field,
                and screen readers announce it). The same is done for the other fields below. */}
            <div className="mb-3">
              <label htmlFor="pf-email" className="form-label text-muted small">Email</label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock" aria-hidden="true" />
                </span>
                <input id="pf-email" className="form-control bg-light" value={profile.email ?? ''}
                  readOnly aria-describedby="pf-email-help" />
              </div>
              <div id="pf-email-help" className="form-text">
                Your email is your sign-in name and cannot be changed here.
              </div>
            </div>

            {/* noValidate turns off the browser's own pop-up messages, so the clearer messages
                written below are the ones the patient sees. */}
            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="pf-name" className="form-label fw-semibold">Full Name</label>
                {/* is-invalid shows the red border and the message below it. */}
                <input id="pf-name" name="fullName" autoComplete="name" maxLength={MAX_NAME}
                  className={`form-control${touched.fullName && nameError ? ' is-invalid' : ''}`}
                  value={form.fullName} onChange={handleChange} onBlur={() => touch('fullName')}
                  required aria-required="true" />
                <div className="invalid-feedback">Please enter your full name.</div>
              </div>

              <div className="mb-3">
                <label htmlFor="pf-phone" className="form-label fw-semibold">Phone Number</label>
                {/* type="tel" opens the number keypad on a phone, and autoComplete lets the browser
                    offer a saved number. */}
                <input id="pf-phone" name="phoneNumber" type="tel" inputMode="tel" autoComplete="tel"
                  maxLength={MAX_PHONE} placeholder="+250 788 123 456"
                  className={`form-control${touched.phoneNumber && phoneError ? ' is-invalid' : ''}`}
                  value={form.phoneNumber} onChange={handleChange} onBlur={() => touch('phoneNumber')} />
                <div className="invalid-feedback">
                  Enter a valid phone number, for example +250 788 123 456.
                </div>
                <div className="form-text">Optional.</div>
              </div>

              <div className="mb-4">
                <label htmlFor="pf-address" className="form-label fw-semibold">Address</label>
                <textarea id="pf-address" name="address" rows={3} autoComplete="street-address"
                  maxLength={MAX_ADDRESS} className="form-control"
                  value={form.address} onChange={handleChange} />
                {/* A counter, because the address is limited to 300 characters. */}
                <div className="form-text text-end">{form.address.length}/{MAX_ADDRESS}</div>
              </div>

              <div className="d-flex gap-2">
                {/* Appears only when there are unsaved changes, and puts everything back as it was. */}
                {dirty && (
                  <button type="button" className="btn btn-outline-secondary" onClick={handleDiscard} disabled={saving}>
                    Discard changes
                  </button>
                )}
                {/* Disabled until something has changed and the form is valid, instead of always
                    being clickable even with nothing to save. */}
                <button type="submit" className="btn btn-primary flex-grow-1" disabled={!canSave}>
                  {saving ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                  Save Changes
                </button>
              </div>
              {!dirty && !saving && (
                <p className="text-muted small text-center mt-2 mb-0">No changes to save.</p>
              )}
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}