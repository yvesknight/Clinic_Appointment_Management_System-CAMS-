const colorMap = {
  Approved:   'primary',
  Completed:  'success',
  Cancelled:  'danger',
  Pending:    'warning',
  Missed:     'secondary',
  Active:     'success',
}

export default function StatusBadge({ status }) {
  const color = colorMap[status] ?? 'secondary'
  return <span className={`badge bg-${color}`}>{status}</span>
}
