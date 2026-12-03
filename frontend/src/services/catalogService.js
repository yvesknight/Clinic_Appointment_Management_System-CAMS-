import api from './api'

export const catalogService = {
  // Specializations
  getSpecializations: () =>
    api.get('/specializations'),

  createSpecialization: (data) =>
    api.post('/specializations', data),

  updateSpecialization: (id, data) =>
    api.put(`/specializations/${id}`, data),

  deleteSpecialization: (id) =>
    api.delete(`/specializations/${id}`),

  // Consultation services
  getConsultationServices: () =>
    api.get('/consultation-services'),

  createConsultationService: (data) =>
    api.post('/consultation-services', data),

  updateConsultationService: (id, data) =>
    api.put(`/consultation-services/${id}`, data),

  deleteConsultationService: (id) =>
    api.delete(`/consultation-services/${id}`),
}
