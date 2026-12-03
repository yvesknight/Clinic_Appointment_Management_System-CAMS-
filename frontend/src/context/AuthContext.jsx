import { createContext, useContext, useState, useCallback } from 'react'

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

  const logout = useCallback(() => {
    localStorage.removeItem('clinic_session')
    setSession(null)
  }, [])

  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

/** Returns { session, login, logout } */
export function useAuth() {
  return useContext(AuthContext)
}
