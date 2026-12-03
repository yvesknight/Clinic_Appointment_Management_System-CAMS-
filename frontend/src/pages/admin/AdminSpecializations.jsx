import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { catalogService } from '../../services/catalogService'

const empty = { name: '', description: '', isActive: true }

export default function AdminSpecializations() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm]       = useState(empty)
  const [editId, setEditId]   = useState(null)
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    catalogService.getSpecializations().then(r => setItems(r.data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  function handleChange(e) {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(prev => ({ ...prev, [e.target.name]: val }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      if (editId) await catalogService.updateSpecialization(editId, form)
      else        await catalogService.createSpecialization(form)
      setMsg({ type: 'success', text: editId ? 'Specialization updated.' : 'Specialization created.' })
      setForm(empty); setEditId(null); load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Save failed.' })
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this specialization? Doctors will be unlinked.')) return
    try {
      await catalogService.deleteSpecialization(id)
      setMsg({ type: 'success', text: 'Deleted.' }); load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Delete failed.' })
    }
  }

  return (
    <DashboardLayout>
      <h4 className="fw-bold mb-4">Specializations</h4>
      <Alert type={msg.type} message={msg.text} onClose={() => setMsg({ type: '', text: '' })} />

      <div className="row g-4">
        {/* Form */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white fw-semibold border-0 pt-3">
              {editId ? 'Edit Specialization' : 'New Specialization'}
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Name</label>
                  <input name="name" className="form-control" value={form.name}
                    onChange={handleChange} required maxLength={200} />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-semibold">Description</label>
                  <textarea name="description" className="form-control" rows={3}
                    value={form.description ?? ''} onChange={handleChange} />
                </div>
                <div className="form-check mb-3">
                  <input type="checkbox" className="form-check-input" id="isActive"
                    name="isActive" checked={form.isActive} onChange={handleChange} />
                  <label className="form-check-label" htmlFor="isActive">Active</label>
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-primary flex-grow-1">
                    {editId ? 'Update' : 'Create'}
                  </button>
                  {editId && (
                    <button type="button" className="btn btn-outline-secondary"
                      onClick={() => { setForm(empty); setEditId(null) }}>Cancel</button>
                  )}
                </div>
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
                    <tr><th>Name</th><th>Doctors</th><th>Active</th><th></th></tr>
                  </thead>
                  <tbody>
                    {items.map(s => (
                      <tr key={s.specializationId}>
                        <td className="fw-semibold">{s.name}</td>
                        <td>{s.doctorCount}</td>
                        <td>{s.isActive ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</td>
                        <td>
                          <button className="btn btn-sm btn-outline-primary me-1"
                            onClick={() => { setEditId(s.specializationId); setForm({ name: s.name, description: s.description ?? '', isActive: s.isActive }) }}>
                            <i className="bi bi-pencil" />
                          </button>
                          <button className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDelete(s.specializationId)}>
                            <i className="bi bi-trash" />
                          </button>
                        </td>
                      </tr>
                    ))}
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
