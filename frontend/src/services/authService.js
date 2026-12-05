import api from './api'

export const authService = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  verifyMfa: (challenge) =>
    api.post('/auth/mfa/verify', challenge),

  beginMfaSetup: () =>
    api.post('/auth/mfa/setup'),

  getMfaStatus: () =>
    api.get('/auth/mfa/status'),

  confirmMfaSetup: (code) =>
    api.post('/auth/mfa/confirm', { code }),

  disableMfa: (password, code) =>
    api.post('/auth/mfa/disable', { password, code }),

  regenerateRecoveryCodes: (password, code) =>
    api.post('/auth/mfa/recovery-codes/regenerate', { password, code }),

  changePassword: (currentPassword, newPassword, confirmPassword) =>
    api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword }),

  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  resetPassword: (token, newPassword, confirmPassword) =>
    api.post('/auth/reset-password', { token, newPassword, confirmPassword }),

  /** FormData required because doctor registration includes file uploads. */
  register: (formData) =>
    api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  logout: () =>
    api.post('/auth/logout'),
}
