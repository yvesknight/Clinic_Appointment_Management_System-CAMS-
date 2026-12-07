import api from './api'

export const doctorService = {
  getDashboard: () =>
    api.get('/doctor/dashboard'),

  getAppointments: (filter) =>
    api.get('/doctor/appointments', { params: { filter } }),

  getAppointment: (id) =>
    api.get(`/doctor/appointments/${id}`),

  updateAppointmentStatus: (id, status) =>
    api.put(`/doctor/appointments/${id}/status`, { status }),

  getProfile: () =>
    api.get('/doctor/profile'),

  updateProfile: (data) =>
    api.put('/doctor/profile', data),

  updateProfilePhoto: (file) => {
    const formData = new FormData()
    formData.append('photo', file)
    return api.put('/doctor/profile/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  getSchedules: () =>
    api.get('/doctor/schedules'),

  replaceSchedules: (schedules) =>
    api.put('/doctor/schedules', { schedules }),

  getUnavailability: () =>
    api.get('/doctor/unavailability'),

  addUnavailability: (data) =>
    api.post('/doctor/unavailability', data),

  deleteUnavailability: (id) =>
    api.delete(`/doctor/unavailability/${id}`),
}
