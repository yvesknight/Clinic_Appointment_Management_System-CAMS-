import api from './api'

export const notificationService = {
  getRecent: () =>
    api.get('/notifications'),

  markAllRead: () =>
    api.put('/notifications/mark-read'),
}
