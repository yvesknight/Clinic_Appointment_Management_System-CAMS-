import Sidebar from './Sidebar'

/**
 * Wraps every authenticated page with the fixed sidebar and scrollable content area.
 */
export default function DashboardLayout({ children }) {
  return (
    <div className="d-flex">
      <Sidebar />
      <main className="main-content flex-grow-1">
        {children}
      </main>
    </div>
  )
}
