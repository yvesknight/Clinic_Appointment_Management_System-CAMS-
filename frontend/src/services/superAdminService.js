import api from './api'

export const superAdminService = {
  getPendingDoctors: () =>
    api.get('/superadmin/doctors'),

  approveDoctor: (id) =>
    api.post(`/superadmin/doctors/${id}/approve`),

  declineDoctor: (id) =>
    api.post(`/superadmin/doctors/${id}/decline`),
}
