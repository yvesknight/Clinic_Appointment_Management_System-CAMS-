import Sidebar from './Sidebar'
import NotificationBell from './NotificationBell'

/**
 * Wraps every authenticated page with the fixed sidebar and scrollable content area.
 */
export default function DashboardLayout({ children }) {
  return (
    <div className="d-flex">
      <Sidebar />
      <main className="main-content flex-grow-1">
        <div className="d-flex justify-content-end mb-3">
          <NotificationBell />
        </div>
        {children}
      </main>
    </div>
  )
}
