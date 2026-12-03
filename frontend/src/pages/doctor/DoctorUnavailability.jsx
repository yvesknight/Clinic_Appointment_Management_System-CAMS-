import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { doctorService } from '../../services/doctorService'

export default function DoctorUnavailability() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm]       = useState({ startAt: '', endAt: '', reason: '' })
  const [saving, setSaving]   = useState(false)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    doctorService.getUnavailability().then(r => setItems(r.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    try {
      await doctorService.addUnavailability(form)
      setMsg({ type: 'success', text: 'Unavailability period added.' })
      setForm({ startAt: '', endAt: '', reason: '' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Failed to add period.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Unavailability</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-4">
        {/* Add form */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">Add Period</div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Start</label>
                  <input type="datetime-local" className="form-control"
                    value={form.startAt} onChange={e => setForm(p => ({ ...p, startAt: e.target.value }))} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">End</label>
                  <input type="datetime-local" className="form-control"
                    value={form.endAt} onChange={e => setForm(p => ({ ...p, endAt: e.target.value }))} required />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Reason (optional)</label>
                  <input className="form-control"
                    value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} />
                </div>
                <button type="submit" className="btn btn-primary w-100" disabled={saving}>
                  {saving ? <span className="spinner-border spinner-border-sm me-1" /> : null}
                  Add
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="col-lg-8">
          {loading ? <LoadingSpinner /> : (
            <div className="card border-0 shadow-sm">
              <div className="card-body p-0">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr><th>Start</th><th>End</th><th>Reason</th></tr>
                  </thead>
                  <tbody>
                    {items.length === 0
                      ? <tr><td colSpan={3} className="text-center text-muted py-4">No unavailability periods.</td></tr>
                      : items.map(u => (
                          <tr key={u.unavailabilityId}>
                            <td>{new Date(u.startAt).toLocaleString()}</td>
                            <td>{new Date(u.endAt).toLocaleString()}</td>
                            <td>{u.reason ?? '—'}</td>
                          </tr>
                        ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
