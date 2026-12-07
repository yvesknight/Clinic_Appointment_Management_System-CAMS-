import { useEffect, useState } from 'react'
import { notificationService } from '../../services/notificationService'

const POLL_INTERVAL_MS = 30000

function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount]     = useState(0)
  const [open, setOpen]                   = useState(false)
  const [loading, setLoading]             = useState(true)

  const load = () => {
    notificationService.getRecent()
      .then(r => {
        setNotifications(r.data.notifications)
        setUnreadCount(r.data.unreadCount)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    const interval = setInterval(load, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead()
      setUnreadCount(0)
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    } catch {
      // Best-effort; the next poll will reconcile either way.
    }
  }

  return (
    <div className="position-relative">
      <button
        type="button"
        className="btn btn-light position-relative rounded-circle"
        style={{ width: 42, height: 42 }}
        onClick={() => setOpen(prev => !prev)}
        aria-label="Notifications"
      >
        <i className="bi bi-bell fs-5" />
        {unreadCount > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: '0.65rem' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="position-fixed top-0 start-0 w-100 h-100" style={{ zIndex: 1040 }}
            onClick={() => setOpen(false)} />
          <div className="card border-0 shadow-lg position-absolute end-0 mt-2"
            style={{ width: 340, zIndex: 1041 }}>
            <div className="card-header bg-white d-flex justify-content-between align-items-center border-0 pt-3">
              <span className="fw-semibold">Notifications</span>
              {unreadCount > 0 && (
                <button className="btn btn-link btn-sm p-0" onClick={handleMarkAllRead}>
                  Mark all as read
                </button>
              )}
            </div>
            <div className="card-body p-0" style={{ maxHeight: 360, overflowY: 'auto' }}>
              {loading ? (
                <p className="text-muted text-center py-4 mb-0 small">Loading…</p>
              ) : notifications.length === 0 ? (
                <p className="text-muted text-center py-4 mb-0 small">No notifications yet.</p>
              ) : (
                notifications.map(n => (
                  <div key={n.notificationId}
                    className={`px-3 py-2 border-bottom ${n.isRead ? '' : 'bg-primary bg-opacity-10'}`}>
                    <div className="d-flex justify-content-between align-items-start">
                      <span className="fw-semibold small">{n.title}</span>
                      <span className="text-muted" style={{ fontSize: '0.7rem' }}>{timeAgo(n.createdAt)}</span>
                    </div>
                    <p className="text-muted small mb-0">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
