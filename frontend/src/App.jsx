import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/shared/ProtectedRoute'

// Auth
import Login    from './pages/auth/Login'
import Register from './pages/auth/Register'
import MfaVerification from './pages/auth/MfaVerification'
import Logout from './pages/auth/Logout'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import SecuritySettings from './pages/auth/SecuritySettings'
import MfaEnrollment from './pages/auth/MfaEnrollment'


// Admin
import AdminDashboard           from './pages/admin/AdminDashboard'
import AdminDoctors             from './pages/admin/AdminDoctors'
import AdminPatients            from './pages/admin/AdminPatients'
import AdminSpecializations     from './pages/admin/AdminSpecializations'
import AdminConsultationServices from './pages/admin/AdminConsultationServices'
import AdminReports             from './pages/admin/AdminReports'

// SuperAdmin
import SuperAdminDoctors from './pages/superadmin/SuperAdminDoctors'

// Doctor
import DoctorDashboard        from './pages/doctor/DoctorDashboard'
import DoctorAppointments     from './pages/doctor/DoctorAppointments'
import DoctorAppointmentDetail from './pages/doctor/DoctorAppointmentDetail'
import DoctorSchedules        from './pages/doctor/DoctorSchedules'
import DoctorUnavailability   from './pages/doctor/DoctorUnavailability'
import DoctorProfile          from './pages/doctor/DoctorProfile'

// Patient
import PatientDashboard       from './pages/patient/PatientDashboard'
import PatientFindDoctors     from './pages/patient/PatientFindDoctors'
import PatientAppointments    from './pages/patient/PatientAppointments'
import PatientBookAppointment from './pages/patient/PatientBookAppointment'
import PatientReschedule      from './pages/patient/PatientReschedule'
import PatientHistory         from './pages/patient/PatientHistory'
import PatientProfile         from './pages/patient/PatientProfile'

function Unauthorized() {
  return (
    <main className="auth-wrapper">
      <section className="auth-card card p-4 p-md-5 text-center" aria-labelledby="denied-title">
        <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-shield-exclamation" /></div>
        <p className="auth-eyebrow">MediQueue Clinic</p>
        <h1 className="h3 fw-bold" id="denied-title">Access denied</h1>
        <p className="text-muted">Your account does not have permission to view this page.</p>
        <Link to="/login" className="btn btn-primary">Back to sign in</Link>
      </section>
    </main>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login"        element={<Login />} />
          <Route path="/register"     element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/mfa/verify" element={<MfaVerification />} />
          <Route path="/mfa/enroll" element={<MfaEnrollment />} />
          <Route path="/logout" element={<Logout />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/security" element={<ProtectedRoute><SecuritySettings /></ProtectedRoute>} />
          <Route path="/"             element={<Navigate to="/login" replace />} />

          {/* Admin */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute role="Admin"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/admin/doctors" element={
            <ProtectedRoute role="Admin"><AdminDoctors /></ProtectedRoute>
          } />
          <Route path="/admin/patients" element={
            <ProtectedRoute role="Admin"><AdminPatients /></ProtectedRoute>
          } />
          <Route path="/admin/specializations" element={
            <ProtectedRoute role="Admin"><AdminSpecializations /></ProtectedRoute>
          } />
          <Route path="/admin/consultation-services" element={
            <ProtectedRoute role="Admin"><AdminConsultationServices /></ProtectedRoute>
          } />
          <Route path="/admin/reports" element={
            <ProtectedRoute role="Admin"><AdminReports /></ProtectedRoute>
          } />

          {/* SuperAdmin */}
          <Route path="/superadmin/doctors" element={
            <ProtectedRoute role="SuperAdmin"><SuperAdminDoctors /></ProtectedRoute>
          } />

          {/* Doctor */}
          <Route path="/doctor/dashboard" element={
            <ProtectedRoute role="Doctor"><DoctorDashboard /></ProtectedRoute>
          } />
          <Route path="/doctor/appointments" element={
            <ProtectedRoute role="Doctor"><DoctorAppointments /></ProtectedRoute>
          } />
          <Route path="/doctor/appointments/:id" element={
            <ProtectedRoute role="Doctor"><DoctorAppointmentDetail /></ProtectedRoute>
          } />
          <Route path="/doctor/schedules" element={
            <ProtectedRoute role="Doctor"><DoctorSchedules /></ProtectedRoute>
          } />
          <Route path="/doctor/unavailability" element={
            <ProtectedRoute role="Doctor"><DoctorUnavailability /></ProtectedRoute>
          } />
          <Route path="/doctor/profile" element={
            <ProtectedRoute role="Doctor"><DoctorProfile /></ProtectedRoute>
          } />

          {/* Patient */}
          <Route path="/patient/dashboard" element={
            <ProtectedRoute role="Patient"><PatientDashboard /></ProtectedRoute>
          } />
          <Route path="/patient/find-doctors" element={
            <ProtectedRoute role="Patient"><PatientFindDoctors /></ProtectedRoute>
          } />
          <Route path="/patient/appointments" element={
            <ProtectedRoute role="Patient"><PatientAppointments /></ProtectedRoute>
          } />
          <Route path="/patient/book" element={
            <ProtectedRoute role="Patient"><PatientBookAppointment /></ProtectedRoute>
          } />
          <Route path="/patient/appointments/:id/reschedule" element={
            <ProtectedRoute role="Patient"><PatientReschedule /></ProtectedRoute>
          } />
          <Route path="/patient/appointments/history" element={
            <ProtectedRoute role="Patient"><PatientHistory /></ProtectedRoute>
          } />
          <Route path="/patient/profile" element={
            <ProtectedRoute role="Patient"><PatientProfile /></ProtectedRoute>
          } />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
