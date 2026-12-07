import { useEffect, useState } from 'react'
import DashboardLayout from '../../components/shared/DashboardLayout'
import LoadingSpinner from '../../components/shared/LoadingSpinner'
import { adminService } from '../../services/adminService'

function toDateInput(d) {
  return d.toISOString().split('T')[0]
}

const presets = [
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 30 Days', days: 30 },
  { label: 'Last 90 Days', days: 90 },
]

const reportsStyles = `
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
  .preset-pill {
    border: 1px solid #eef0f4;
    background: #ffffff;
    color: #475569;
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.35rem 0.85rem;
    border-radius: 999px;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .preset-pill:hover {
    background: #f8fafc;
    color: #0f172a;
  }
  .preset-pill.active {
    background: #eff6ff;
    border-color: #bfdbfe;
    color: #2563eb;
    font-weight: 600;
  }
  .date-input-clean {
    border: 1px solid #e2e8f0;
    border-radius: 9px;
    padding: 0.42rem 0.75rem;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
    color: #0f172a;
    background-color: #ffffff;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .date-input-clean:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
    outline: none;
  }
  .btn-dark-minimal {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    border-radius: 9px;
    font-size: 0.84rem;
    font-weight: 500;
    padding: 0.45rem 1rem;
    transition: background-color 0.15s ease;
  }
  .btn-dark-minimal:hover:not(:disabled) {
    background-color: #2563eb;
    color: #ffffff;
  }
  .kpi-card {
    background: #ffffff;
    border: 1px solid #eef0f4;
    border-radius: 14px;
    padding: 1.25rem;
  }
  .kpi-icon-pill {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.05rem;
    flex-shrink: 0;
  }
  .spec-row {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid #f1f5f9;
    transition: background-color 0.15s ease;
  }
  .spec-row:last-child {
    border-bottom: none;
  }
  .spec-row:hover {
    background-color: #f8fafc;
  }
  .progress-track {
    height: 6px;
    border-radius: 999px;
    background-color: #f1f5f9;
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    border-radius: 999px;
    background-color: #2563eb;
    transition: width 0.3s ease;
  }
  .count-badge-soft {
    font-variant-numeric: tabular-nums;
    font-size: 0.8rem;
    font-weight: 600;
    color: #2563eb;
    background-color: #eff6ff;
    border: 1px solid #dbeafe;
    padding: 0.2rem 0.65rem;
    border-radius: 999px;
  }
`

export default function AdminReports() {
  const today    = new Date()
  const monthAgo = new Date(today)
  monthAgo.setDate(today.getDate() - 30)

  const [from, setFrom]               = useState(toDateInput(monthAgo))
  const [to, setTo]                   = useState(toDateInput(today))
  const [activePreset, setActivePreset] = useState(30)
  const [data, setData]               = useState(null)
  const [loading, setLoading]         = useState(false)

  function load(overrideFrom = from, overrideTo = to) {
    setLoading(true)
    adminService
      .getReports({ from: overrideFrom, to: overrideTo })
      .then((r) => setData(r.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => load(from, to), []) // eslint-disable-line

  function applyPreset(days) {
    const end   = new Date()
    const start = new Date(end)
    start.setDate(end.getDate() - days)

    const nextFrom = toDateInput(start)
    const nextTo   = toDateInput(end)

    setActivePreset(days)
    setFrom(nextFrom)
    setTo(nextTo)
    load(nextFrom, nextTo)
  }

  const total = data?.totalAppointments ?? 0
  const completedRate = total > 0 ? Math.round((data.completedAppointments / total) * 100) : 0
  const cancelledRate = total > 0 ? Math.round((data.cancelledAppointments / total) * 100) : 0

  const sortedSpecs = [...(data?.bySpecialization ?? [])].sort(
    (a, b) => b.appointmentCount - a.appointmentCount
  )
  const maxSpecCount = sortedSpecs.reduce(
    (max, item) => Math.max(max, item.appointmentCount),
    0
  )

  return (
    <DashboardLayout>
      <style>{reportsStyles}</style>

      {/* Header */}
      <div className="d-flex align-items-end justify-content-between flex-wrap gap-3 mb-4">
        <div>
          <div className="micro-label mb-1">Analytics</div>
          <h4 className="fw-bold text-dark mb-0" style={{ letterSpacing: '-0.02em' }}>
            Clinic Reports
          </h4>
        </div>

        {/* Quick Range Presets */}
        <div className="d-flex align-items-center flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.days}
              type="button"
              className={`preset-pill ${activePreset === p.days ? 'active' : ''}`}
              onClick={() => applyPreset(p.days)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Date Range Toolbar */}
      <div className="surface-box p-3 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div className="d-flex align-items-center flex-wrap gap-3">
            <div className="d-flex align-items-center gap-2">
              <label className="text-muted small fw-medium mb-0">From</label>
              <input
                type="date"
                className="date-input-clean"
                value={from}
                max={to}
                onChange={(e) => {
                  setActivePreset(null)
                  setFrom(e.target.value)
                }}
              />
            </div>

            <div className="d-flex align-items-center gap-2">
              <label className="text-muted small fw-medium mb-0">To</label>
              <input
                type="date"
                className="date-input-clean"
                value={to}
                min={from}
                onChange={(e) => {
                  setActivePreset(null)
                  setTo(e.target.value)
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn-dark-minimal d-flex align-items-center gap-2"
            disabled={loading}
            onClick={() => load()}
          >
            <i className="bi bi-arrow-repeat" />
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      {loading && <LoadingSpinner />}

      {!loading && data && (
        <>
          {/* Summary KPI Row */}
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <div className="kpi-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small fw-medium mb-1">Total Appointments</div>
                  <div className="fs-3 fw-bold text-dark lh-1">{data.totalAppointments}</div>
                </div>
                <div className="kpi-icon-pill bg-primary bg-opacity-10 text-primary">
                  <i className="bi bi-calendar3" />
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="kpi-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small fw-medium mb-1">Completed</div>
                  <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-3 fw-bold text-dark lh-1">
                      {data.completedAppointments}
                    </span>
                    <span className="text-success fw-medium" style={{ fontSize: '0.78rem' }}>
                      {completedRate}%
                    </span>
                  </div>
                </div>
                <div className="kpi-icon-pill bg-success bg-opacity-10 text-success">
                  <i className="bi bi-check2-circle" />
                </div>
              </div>
            </div>

            <div className="col-md-4">
              <div className="kpi-card d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small fw-medium mb-1">Cancelled</div>
                  <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-3 fw-bold text-dark lh-1">
                      {data.cancelledAppointments}
                    </span>
                    <span className="text-danger fw-medium" style={{ fontSize: '0.78rem' }}>
                      {cancelledRate}%
                    </span>
                  </div>
                </div>
                <div className="kpi-icon-pill bg-danger bg-opacity-10 text-danger">
                  <i className="bi bi-x-circle" />
                </div>
              </div>
            </div>
          </div>

          {/* Appointments by Specialization Breakdown */}
          <div className="surface-box overflow-hidden">
            <div
              className="px-4 py-3 border-bottom d-flex align-items-center justify-content-between"
              style={{ borderColor: '#eef0f4' }}
            >
              <span className="fw-semibold text-dark small">
                Appointments by Specialization
              </span>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {from} — {to}
              </span>
            </div>

            {sortedSpecs.length === 0 ? (
              <div className="text-center py-5 px-3">
                <div
                  className="d-inline-flex align-items-center justify-content-center rounded-3 bg-light text-muted mb-2"
                  style={{ width: 42, height: 42 }}
                >
                  <i className="bi bi-bar-chart fs-5" />
                </div>
                <div className="fw-semibold text-dark small mb-1">No report data</div>
                <p className="text-muted small mb-0">
                  No appointments were recorded within the selected date range.
                </p>
              </div>
            ) : (
              <div>
                {sortedSpecs.map((s) => {
                  const barPct =
                    maxSpecCount > 0
                      ? Math.round((s.appointmentCount / maxSpecCount) * 100)
                      : 0
                  const sharePct =
                    total > 0 ? Math.round((s.appointmentCount / total) * 100) : 0

                  return (
                    <div key={s.specializationName} className="spec-row">
                      <div className="d-flex align-items-center justify-content-between gap-3 mb-2">
                        <span className="fw-semibold text-dark small">
                          {s.specializationName}
                        </span>
                        <div className="d-flex align-items-center gap-2">
                          <span className="text-muted" style={{ fontSize: '0.76rem' }}>
                            {sharePct}%
                          </span>
                          <span className="count-badge-soft">
                            {s.appointmentCount}
                          </span>
                        </div>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      )}
    </DashboardLayout>
  )
}