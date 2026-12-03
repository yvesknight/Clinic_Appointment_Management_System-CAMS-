import axios from 'axios'

/**
 * Base Axios instance.
 * The Vite dev-server proxy forwards /api/* to https://localhost:7004,
 * so we only need a relative base URL here.
 */
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

/**
 * Request interceptor — attaches the JWT from localStorage to every
 * outgoing request automatically.
 */
api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('clinic_session')
  if (raw) {
    try {
      const { accessToken } = JSON.parse(raw)
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`
      }
    } catch {
      // corrupted entry — ignore, the user will be redirected to login
    }
  }
  return config
})

/**
 * Response interceptor — on 401, clear the session and redirect to /login.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('clinic_session')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
