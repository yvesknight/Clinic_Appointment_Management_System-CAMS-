const dashboardPaths = {
  Admin: '/admin/dashboard',
  SuperAdmin: '/superadmin/doctors',
  Doctor: '/doctor/dashboard',
  Patient: '/patient/dashboard',
}

export function dashboardPathForRole(role) {
  return dashboardPaths[role] ?? '/unauthorized'
}
