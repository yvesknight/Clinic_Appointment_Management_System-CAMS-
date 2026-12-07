import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import Alert from '../../components/shared/Alert'
import { catalogService } from '../../services/catalogService'

const empty = { name: '', description: '', isActive: true }

const specializationsStyles = `
  .micro-label {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #94a3b8;
  }
  .surface-box {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
  }
  .minimal-label {
    font-size: 0.8rem;
    font-weight: 600;
    color: #334155;
    margin-bottom: 0.4rem;
  }
  .minimal-input {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 0.6rem 0.85rem;
    font-size: 0.9rem;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .minimal-input:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .minimal-switch {
    width: 2.25rem !important;
    height: 1.2rem !important;
    cursor: pointer;
  }
  .minimal-switch:checked {
    background-color: #2563eb;
    border-color: #2563eb;
  }
  .btn-dark-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-size: 0.85rem;
    font-weight: 500;
    padding: 0.58rem 1.15rem;
    transition: background-color 0.15s ease;
  }
  .btn-dark-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .btn-dark-minimal:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
  .search-shell {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 10px;
    padding: 0.25rem 0.75rem;
    transition: border-color 0.15s ease;
  }
  .search-shell:focus-within {
    border-color: #cbd5e1;
  }
  .search-shell input {
    border: none !important;
    box-shadow: none !important;
    font-size: 0.875rem;
    background: transparent;
  }
  .spec-table th {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    background-color: #f8fafc;
    border-bottom: 1px solid #eef0f4;
    padding: 0.85rem 1.25rem;
  }
  .spec-table td {
    padding: 0.95rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: middle;
    font-size: 0.9rem;
    color: #334155;
  }
  .spec-table tbody tr:last-child td {
    border-bottom: none;
  }
  .spec-table tbody tr:hover {
    background-color: #f8fafc;
  }
  .spec-table tbody tr.editing-row {
    background-color: #eff6ff;
  }
  .count-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.78rem;
    font-weight: 500;
    color: #475569;
    background-color: #f8fafc;
    border: 1px solid #eef0f4;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
  }
  .status-pill-active {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #16a34a;
    background-color: #f0fdf4;
    border: 1px solid #bbf7d0;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
  }
  .status-pill-inactive {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.75rem;
    font-weight: 500;
    color: #64748b;
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
  }
  .btn-icon-subtle {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: #64748b;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s ease;
  }
  .btn-icon-subtle:hover {
    background-color: #f1f5f9;
    color: #0f172a;
  }
  .btn-icon-danger:hover {
    background-color: #fef2f2;
    color: #dc2626;
  }
`

export default function AdminSpecializations() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [form, setForm]       = useState(empty)
  const [editId, setEditId]   = useState(null)
  const [query, setQuery]     = useState('')
  const [msg, setMsg]         = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    catalogService
      .getSpecializations()
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  function handleChange(e) {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((prev) => ({ ...prev, [e.target.name]: val }))
  }

  function startEdit(s) {
    setEditId(s.specializationId)
    setForm({
      name: s.name,
      description: s.description ?? '',
      isActive: s.isActive,
    })
    setMsg({ type: '', text: '' })
  }

  function resetForm() {
    setForm(empty)
    setEditId(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMsg({ type: '', text: '' })
    try {
      if (editId) {
        await catalogService.updateSpecialization(editId, form)
      } else {
        await catalogService.createSpecialization(form)
      }
      setMsg({
        type: 'success',
        text: editId ? 'Specialization updated.' : 'Specialization created.',
      })
      resetForm()
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Save failed.' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete "${name}"? Linked doctors will be unassigned.`)) return
    setMsg({ type: '', text: '' })
    try {
      await catalogService.deleteSpecialization(id)
      if (editId === id) resetForm()
      setMsg({ type: 'success', text: 'Specialization deleted.' })
      load()
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.error ?? 'Delete failed.' })
    }
  }

  const filtered = items.filter((s) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      s.name?.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q)
    )
  })

  return (
    <DashboardLayout>
      <style>{specializationsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Medical Catalog</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Specializations
          </h4>
        </div>

        {!loading && (
          <span className="text-muted small">
            {items.length} {items.length === 1 ? 'specialty' : 'specialties'} configured
          </span>
        )}
      </div>

      <Alert
        type={msg.type}
        message={msg.text}
        onClose={() => setMsg({ type: '', text: '' })}
      />

      <div className="row g-4 align-items-start">
        {/* LEFT COLUMN: Create / Edit Form */}
        <div className="col-lg-4">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">
                {editId ? 'Edit Specialization' : 'New Specialization'}
              </span>
              {editId && (
                <span className="badge rounded-pill bg-primary bg-opacity-10 text-primary fw-medium">
                  Editing
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="p-4">
              <div className="mb-3">
                <label className="form-label minimal-label">Specialty Name</label>
                <input
                  name="name"
                  className="form-control minimal-input"
                  placeholder="e.g. Cardiology, Pediatrics…"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={200}
                />
              </div>

              <div className="mb-3">
                <label className="form-label minimal-label">
                  Description <span className="text-muted fw-normal">(optional)</span>
                </label>
                <textarea
                  name="description"
                  className="form-control minimal-input"
                  rows={3}
                  placeholder="Brief clinical scope or notes…"
                  value={form.description ?? ''}
                  onChange={handleChange}
                />
              </div>

              <div
                className="d-flex align-items-center justify-content-between p-3 rounded-3 mb-4"
                style={{ backgroundColor: '#f8fafc', border: '1px solid #eef0f4' }}
              >
                <div>
                  <label
                    htmlFor="isActive"
                    className="fw-semibold text-dark small mb-0 d-block"
                    style={{ cursor: 'pointer' }}
                  >
                    Active Status
                  </label>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                    Visible to doctors & patients
                  </span>
                </div>
                <div className="form-check form-switch mb-0">
                  <input
                    type="checkbox"
                    className="form-check-input minimal-switch"
                    id="isActive"
                    name="isActive"
                    checked={form.isActive}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                <button
                  type="submit"
                  className="btn-dark-minimal flex-grow-1"
                  disabled={saving}
                >
                  {saving && <span className="spinner-border spinner-border-sm me-2" />}
                  {editId ? 'Save Changes' : 'Create Specialty'}
                </button>
                {editId && (
                  <button
                    type="button"
                    className="btn btn-light btn-sm px-3 py-2 rounded-3 border text-muted fw-medium"
                    disabled={saving}
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: Specializations Directory */}
        <div className="col-lg-8">
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">All Specializations</span>

              <div className="search-shell d-flex align-items-center gap-2" style={{ minWidth: 220 }}>
                <i className="bi bi-search text-muted small" />
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Filter specialties…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-muted p-0 text-decoration-none"
                    onClick={() => setQuery('')}
                  >
                    <i className="bi bi-x" />
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="p-4">
                <LoadingSpinner />
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table spec-table mb-0">
                  <thead>
                    <tr>
                      <th>Specialization</th>
                      <th>Doctors</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-5">
                          {items.length === 0
                            ? 'No specializations configured yet.'
                            : 'No specializations match your search.'}
                        </td>
                      </tr>
                    ) : (
                      filtered.map((s) => {
                        const isEditingRow = editId === s.specializationId

                        return (
                          <tr
                            key={s.specializationId}
                            className={isEditingRow ? 'editing-row' : ''}
                          >
                            <td>
                              <div className="fw-semibold text-dark">{s.name}</div>
                              {s.description && (
                                <div
                                  className="text-muted text-truncate"
                                  style={{ fontSize: '0.78rem', maxWidth: 320 }}
                                >
                                  {s.description}
                                </div>
                              )}
                            </td>

                            <td>
                              <span className="count-pill">
                                <i className="bi bi-person-badge text-muted" />
                                {s.doctorCount}
                              </span>
                            </td>

                            <td>
                              {s.isActive ? (
                                <span className="status-pill-active">Active</span>
                              ) : (
                                <span className="status-pill-inactive">Inactive</span>
                              )}
                            </td>

                            <td className="text-end">
                              <div className="d-inline-flex align-items-center gap-1">
                                <button
                                  type="button"
                                  title="Edit"
                                  className="btn-icon-subtle"
                                  onClick={() => startEdit(s)}
                                >
                                  <i className="bi bi-pencil" style={{ fontSize: '0.85rem' }} />
                                </button>
                                <button
                                  type="button"
                                  title="Delete"
                                  className="btn-icon-subtle btn-icon-danger"
                                  onClick={() => handleDelete(s.specializationId, s.name)}
                                >
                                  <i className="bi bi-trash" style={{ fontSize: '0.85rem' }} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}