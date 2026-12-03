const colorMap = {
  Confirmed:  'primary',
  Completed:  'success',
  Cancelled:  'danger',
  Pending:    'warning',
  NoShow:     'secondary',
  Active:     'success',
  Scheduled:  'info',
}

export default function StatusBadge({ status }) {
  const color = colorMap[status] ?? 'secondary'
  return <span className={`badge bg-${color}`}>{status}</span>
}
