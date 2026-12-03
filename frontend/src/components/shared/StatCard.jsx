export default function StatCard({ title, value, icon, color = 'primary', subtitle }) {
  return (
    <div className="card stat-card h-100">
      <div className="card-body">
        <div className="d-flex align-items-center justify-content-between">
          <div>
            <p className="text-muted small mb-1">{title}</p>
            <h3 className={`fw-bold text-${color} mb-0`}>{value ?? '—'}</h3>
            {subtitle && <small className="text-muted">{subtitle}</small>}
          </div>
          <div className={`bg-${color} bg-opacity-10 rounded-3 p-3`}>
            <i className={`bi ${icon} fs-4 text-${color}`} />
          </div>
        </div>
      </div>
    </div>
  )
}
