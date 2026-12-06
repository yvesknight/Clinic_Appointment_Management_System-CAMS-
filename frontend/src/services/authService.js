
import api from './api'

export const authService = {
  // No session exists yet at this point, so a 401 here (wrong credentials, or a doctor
  // account that is pending/declined) must not trigger the "session expired" redirect.
  login: (email, password) =>
    api.post('/auth/login', { email, password }, { skipAuthRedirect: true }),

  verifyMfa: (challenge) =>
    api.post('/auth/mfa/verify', challenge),

  // First-time MFA enrollment uses a restricted enrollment token.
  beginMfaSetup: (enrollmentToken = null) =>
    api.post('/auth/mfa/setup', null, enrollmentToken
      ? {
          headers: {
            Authorization: `Bearer ${enrollmentToken}`,
          },
          skipAuthRedirect: true,
        }
      : {}),

  getMfaStatus: () =>
    api.get('/auth/mfa/status'),

  confirmMfaSetup: (code, enrollmentToken = null) =>
    api.post('/auth/mfa/confirm', { code }, enrollmentToken
      ? {
          headers: {
            Authorization: `Bearer ${enrollmentToken}`,
          },
          skipAuthRedirect: true,
        }
      : {}),

  disableMfa: (password, code) =>
    api.post('/auth/mfa/disable', { password, code }),

  regenerateRecoveryCodes: (password, code) =>
    api.post('/auth/mfa/recovery-codes/regenerate', { password, code }),

  changePassword: (currentPassword, newPassword, confirmPassword) =>
    api.post('/auth/change-password', {
      currentPassword,
      newPassword,
      confirmPassword,
    }),

  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  resetPassword: (token, newPassword, confirmPassword) =>
    api.post('/auth/reset-password', {
      token,
      newPassword,
      confirmPassword,
    }),

  /** FormData is required because doctor registration includes file uploads. */
  register: (formData) =>
    api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  logout: () =>
    api.post('/auth/logout'),
}
