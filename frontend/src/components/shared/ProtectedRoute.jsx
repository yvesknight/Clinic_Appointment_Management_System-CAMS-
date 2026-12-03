import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * Wraps a route so only authenticated users with the required role can access it.
 * Unauthenticated users → /login
 * Wrong role → /unauthorized
 */
export default function ProtectedRoute({ children, role }) {
  const { session } = useAuth()

  if (!session) return <Navigate to="/login" replace />
  if (role && session.role !== role) return <Navigate to="/unauthorized" replace />

  return children
}
