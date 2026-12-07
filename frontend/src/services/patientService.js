import api from './api'

export const patientService = {
  getDashboard: () =>
    api.get('/patient/dashboard'),

  findDoctors: (params) =>
    api.get('/patient/doctors', { params }),

  getDoctorAvailability: (doctorId) =>
    api.get(`/patient/doctors/${doctorId}/availability`),

  getAppointments: () =>
    api.get('/patient/appointments'),

  getAppointmentHistory: () =>
    api.get('/patient/appointments/history'),

  getAppointment: (id) =>
    api.get(`/patient/appointments/${id}`),

  bookAppointment: (data) =>
    api.post('/patient/appointments', data),

  rescheduleAppointment: (id, data) =>
    api.put(`/patient/appointments/${id}/reschedule`, data),

  cancelAppointment: (id) =>
    api.put(`/patient/appointments/${id}/cancel`),

  getProfile: () =>
    api.get('/patient/profile'),

  updateProfile: (data) =>
    api.put('/patient/profile', data),
}
