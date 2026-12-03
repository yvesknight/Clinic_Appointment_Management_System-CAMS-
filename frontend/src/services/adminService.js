import api from './api'

export const adminService = {
  getDashboard: () =>
    api.get('/admin/dashboard'),

  getDoctors: (params) =>
    api.get('/admin/doctors', { params }),

  getDoctor: (id) =>
    api.get(`/admin/doctors/${id}`),

  requestApproval: (id) =>
    api.post(`/admin/doctors/${id}/request-approval`),

  getPatients: (params) =>
    api.get('/admin/patients', { params }),

  getPatient: (id) =>
    api.get(`/admin/patients/${id}`),

  deletePatient: (id) =>
    api.delete(`/admin/patients/${id}`),

  getReports: (params) =>
    api.get('/admin/reports', { params }),
}
