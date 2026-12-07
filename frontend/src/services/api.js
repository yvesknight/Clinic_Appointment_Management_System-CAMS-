
import axios from 'axios'

/**
 * In local dev this stays '/api' and Vite proxies it to the backend.
 * In production (frontend and backend on different origins) set
 * VITE_API_BASE_URL to the deployed API's full URL, e.g.
 * https://cams-api.onrender.com/api
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

/** Origin the API serves static uploads from, derived from the base URL. */
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')

/** Doctor profile pictures/certificates come back as paths relative to the API's own origin. */
export function resolveAssetUrl(path) {
  if (!path) return path
  if (/^https?:\/\//i.test(path)) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

/**
 * Shared API client.
 */
const api = axios.create({
  baseURL: API_BASE_URL,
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
