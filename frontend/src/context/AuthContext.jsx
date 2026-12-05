import { createContext, useContext, useState, useCallback } from 'react'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

/**
 * Reads the persisted session from localStorage so the user stays
 * logged in across page refreshes.
 */
function loadSession() {
  try {
    const raw = localStorage.getItem('clinic_session')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  const login = useCallback((data) => {
    // data = { accessToken, role, fullName, email, userId }
    localStorage.setItem('clinic_session', JSON.stringify(data))
    setSession(data)
  }, [])

  const updateAccessToken = useCallback((accessToken) => {
    setSession(previous => {
      if (!previous) return previous
      const updated = { ...previous, accessToken }
      localStorage.setItem('clinic_session', JSON.stringify(updated))
      return updated
    })
  }, [])

  const clearSession = useCallback(() => {
    localStorage.removeItem('clinic_session')
    setSession(null)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // The local session must still be cleared if the API is unavailable.
    } finally {
      clearSession()
    }
  }, [clearSession])

  return (
    <AuthContext.Provider value={{ session, login, logout, updateAccessToken, clearSession }}>
      {children}
    </AuthContext.Provider>
  )
}

/** Returns { session, login, logout } */
export function useAuth() {
  return useContext(AuthContext)
}
