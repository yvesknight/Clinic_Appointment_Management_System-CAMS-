
import axios from 'axios'

/**
 * Shared API client.
 * Vite forwards /api requests to the ASP.NET Core backend.
 */
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

/**
 * Attach the normal authenticated session token.
 * Restricted MFA enrollment requests supply their own token.
 */
api.interceptors.request.use((config) => {
  if (!config.skipAuthRedirect) {
    const raw = localStorage.getItem('clinic_session')

    if (raw) {
      try {
        const { accessToken } = JSON.parse(raw)

        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`
        }
      } catch {
        // Ignore corrupted session data.
      }
    }
  }

  return config
})

/**
 * Handle expired normal authenticated sessions.
 * Enrollment requests use a separate restricted token.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.skipAuthRedirect
    ) {
      localStorage.removeItem('clinic_session')
      window.location.href = '/login'
    }

    return Promise.reject(error)
  }
)

export default api
