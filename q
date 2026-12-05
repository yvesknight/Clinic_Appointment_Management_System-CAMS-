[1mdiff --git a/frontend/src/App.jsx b/frontend/src/App.jsx[m
[1mindex c7b9153..1bc7110 100644[m
[1m--- a/frontend/src/App.jsx[m
[1m+++ b/frontend/src/App.jsx[m
[36m@@ -10,6 +10,8 @@[m [mimport Logout from './pages/auth/Logout'[m
 import ForgotPassword from './pages/auth/ForgotPassword'[m
 import ResetPassword from './pages/auth/ResetPassword'[m
 import SecuritySettings from './pages/auth/SecuritySettings'[m
[32m+[m[32mimport MfaEnrollment from './pages/auth/MfaEnrollment'[m
[32m+[m
 [m
 // Admin[m
 import AdminDashboard           from './pages/admin/AdminDashboard'[m
[36m@@ -64,6 +66,7 @@[m [mexport default function App() {[m
           <Route path="/forgot-password" element={<ForgotPassword />} />[m
           <Route path="/reset-password" element={<ResetPassword />} />[m
           <Route path="/mfa/verify" element={<MfaVerification />} />[m
[32m+[m[32m          <Route path="/mfa/enroll" element={<MfaEnrollment />} />[m
           <Route path="/logout" element={<Logout />} />[m
           <Route path="/unauthorized" element={<Unauthorized />} />[m
           <Route path="/security" element={<ProtectedRoute><SecuritySettings /></ProtectedRoute>} />[m
[1mdiff --git a/frontend/src/pages/auth/Login.jsx b/frontend/src/pages/auth/Login.jsx[m
[1mindex dcb3607..a347e72 100644[m
[1m--- a/frontend/src/pages/auth/Login.jsx[m
[1m+++ b/frontend/src/pages/auth/Login.jsx[m
[36m@@ -1,3 +1,4 @@[m
[32m+[m
 import { useState } from 'react'[m
 import { useLocation, useNavigate, Link } from 'react-router-dom'[m
 import { useAuth } from '../../context/AuthContext'[m
[36m@@ -10,38 +11,94 @@[m [mexport default function Login() {[m
   const navigate = useNavigate()[m
   const location = useLocation()[m
 [m
[31m-  const [form, setForm]     = useState({ email: '', password: '' })[m
[31m-  const [error, setError]   = useState('')[m
[31m-  const [message, setMessage] = useState(location.state?.message ?? '')[m
[32m+[m[32m  const [form, setForm] = useState({[m
[32m+[m[32m    email: '',[m
[32m+[m[32m    password: '',[m
[32m+[m[32m  })[m
[32m+[m
[32m+[m[32m  const [error, setError] = useState('')[m
[32m+[m[32m  const [message, setMessage] = useState([m
[32m+[m[32m    location.state?.message ?? ''[m
[32m+[m[32m  )[m
   const [loading, setLoading] = useState(false)[m
 [m
   function handleChange(e) {[m
[31m-    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))[m
[32m+[m[32m    setForm(prev => ({[m
[32m+[m[32m      ...prev,[m
[32m+[m[32m      [e.target.name]: e.target.value,[m
[32m+[m[32m    }))[m
   }[m
 [m
   async function handleSubmit(e) {[m
     e.preventDefault()[m
[32m+[m
     setError('')[m
     setMessage('')[m
     setLoading(true)[m
[32m+[m
     try {[m
[31m-      const { data } = await authService.login(form.email, form.password)[m
[32m+[m[32m      const { data } = await authService.login([m
[32m+[m[32m        form.email.trim(),[m
[32m+[m[32m        form.password[m
[32m+[m[32m      )[m
[32m+[m
       if (data.requiresMfa) {[m
         if (!data.mfaChallengeToken) {[m
[31m-          setError('The verification challenge could not be started. Please try again.')[m
[32m+[m[32m          setError([m
[32m+[m[32m            'The verification challenge could not be started. Please try again.'[m
[32m+[m[32m          )[m
[32m+[m[32m          return[m
[32m+[m[32m        }[m
[32m+[m
[32m+[m[32m        navigate('/mfa/verify', {[m
[32m+[m[32m          replace: true,[m
[32m+[m[32m          state: {[m
[32m+[m[32m            challengeToken: data.mfaChallengeToken,[m
[32m+[m[32m          },[m
[32m+[m[32m        })[m
[32m+[m
[32m+[m[32m        return[m
[32m+[m[32m      }[m
[32m+[m
[32m+[m[32m      if (data.requiresMfaEnrollment) {[m
[32m+[m[32m        if (!data.enrollmentToken) {[m
[32m+[m[32m          setError([m
[32m+[m[32m            'MFA enrollment could not be started. Please try again.'[m
[32m+[m[32m          )[m
           return[m
         }[m
[31m-        navigate('/mfa/verify', { replace: true, state: { challengeToken: data.mfaChallengeToken } })[m
[32m+[m
[32m+[m[32m        navigate('/mfa/enroll', {[m
[32m+[m[32m          replace: true,[m
[32m+[m[32m          state: {[m
[32m+[m[32m            enrollmentToken: data.enrollmentToken,[m
[32m+[m[32m            role: data.role,[m
[32m+[m[32m            fullName: data.fullName,[m
[32m+[m[32m            email: data.email,[m
[32m+[m[32m            userId: data.userId,[m
[32m+[m[32m          },[m
[32m+[m[32m        })[m
[32m+[m
         return[m
       }[m
[32m+[m
       if (!data.accessToken || !data.role) {[m
[31m-        setError('Sign-in could not be completed. Please try again.')[m
[32m+[m[32m        setError([m
[32m+[m[32m          'Sign-in could not be completed. Please try again.'[m
[32m+[m[32m        )[m
         return[m
       }[m
[32m+[m
       login(data)[m
[31m-      navigate(dashboardPathForRole(data.role), { replace: true })[m
[32m+[m
[32m+[m[32m      navigate(dashboardPathForRole(data.role), {[m
[32m+[m[32m        replace: true,[m
[32m+[m[32m      })[m
     } catch (err) {[m
[31m-      setError(err.response?.data?.error ?? 'Login failed. Please try again.')[m
[32m+[m[32m      setError([m
[32m+[m[32m        err.response?.data?.error ??[m
[32m+[m[32m        'Login failed. Please try again.'[m
[32m+[m[32m      )[m
     } finally {[m
       setLoading(false)[m
     }[m
[36m@@ -51,18 +108,41 @@[m [mexport default function Login() {[m
     <div className="auth-wrapper">[m
       <div className="auth-card card p-4 p-md-5">[m
         <div className="text-center mb-4">[m
[31m-          <div className="auth-brand-mark" aria-hidden="true"><i className="bi bi-hospital" /></div>[m
[32m+[m[32m          <div className="auth-brand-mark" aria-hidden="true">[m
[32m+[m[32m            <i className="bi bi-hospital" />[m
[32m+[m[32m          </div>[m
[32m+[m
           <p className="auth-eyebrow">MediQueue Clinic</p>[m
[31m-          <h1 className="h3 fw-bold mt-1">Welcome back</h1>[m
[31m-          <p className="text-muted mb-0">Sign in to manage your care and appointments.</p>[m
[32m+[m
[32m+[m[32m          <h1 className="h3 fw-bold mt-1">[m
[32m+[m[32m            Welcome back[m
[32m+[m[32m          </h1>[m
[32m+[m
[32m+[m[32m          <p className="text-muted mb-0">[m
[32m+[m[32m            Sign in to manage your care and appointments.[m
[32m+[m[32m          </p>[m
         </div>[m
 [m
[31m-        <Alert message={error} onClose={() => setError('')} />[m
[31m-        <Alert type="success" message={message} onClose={() => setMessage('')} />[m
[32m+[m[32m        <Alert[m
[32m+[m[32m          message={error}[m
[32m+[m[32m          onClose={() => setError('')}[m
[32m+[m[32m        />[m
[32m+[m
[32m+[m[32m        <Alert[m
[32m+[m[32m          type="success"[m
[32m+[m[32m          message={message}[m
[32m+[m[32m          onClose={() => setMessage('')}[m
[32m+[m[32m        />[m
 [m
         <form onSubmit={handleSubmit}>[m
           <div className="mb-3">[m
[31m-            <label className="form-label fw-semibold" htmlFor="login-email">Email address</label>[m
[32m+[m[32m            <label[m
[32m+[m[32m              className="form-label fw-semibold"[m
[32m+[m[32m              htmlFor="login-email"[m
[32m+[m[32m            >[m
[32m+[m[32m              Email address[m
[32m+[m[32m            </label>[m
[32m+[m
             <input[m
               id="login-email"[m
               type="email"[m
[36m@@ -78,14 +158,20 @@[m [mexport default function Login() {[m
           </div>[m
 [m
           <div className="mb-4">[m
[31m-            <label className="form-label fw-semibold" htmlFor="login-password">Password</label>[m
[32m+[m[32m            <label[m
[32m+[m[32m              className="form-label fw-semibold"[m
[32m+[m[32m              htmlFor="login-password"[m
[32m+[m[32m            >[m
[32m+[m[32m              Password[m
[32m+[m[32m            </label>[m
[32m+[m
             <input[m
               id="login-password"[m
               type="password"[m
               name="password"[m
               autoComplete="current-password"[m
               className="form-control"[m
[31m-              placeholder="••••••••"[m
[32m+[m[32m              placeholder="Enter your password"[m
               value={form.password}[m
               onChange={handleChange}[m
               required[m
[36m@@ -97,20 +183,31 @@[m [mexport default function Login() {[m
             className="btn btn-primary w-100"[m
             disabled={loading}[m
           >[m
[31m-            {loading[m
[31m-              ? <><span className="spinner-border spinner-border-sm me-2" />Signing in…</>[m
[31m-              : 'Sign In'[m
[31m-            }[m
[32m+[m[32m            {loading ? ([m
[32m+[m[32m              <>[m
[32m+[m[32m                <span className="spinner-border spinner-border-sm me-2" />[m
[32m+[m[32m                Signing in...[m
[32m+[m[32m              </>[m
[32m+[m[32m            ) : ([m
[32m+[m[32m              'Sign In'[m
[32m+[m[32m            )}[m
           </button>[m
         </form>[m
 [m
         <p className="text-end small mt-3 mb-0">[m
[31m-          <Link to="/forgot-password">Forgot password?</Link>[m
[32m+[m[32m          <Link to="/forgot-password">[m
[32m+[m[32m            Forgot password?[m
[32m+[m[32m          </Link>[m
         </p>[m
 [m
         <p className="text-center text-muted small mt-4 mb-0">[m
           Don&apos;t have an account?{' '}[m
[31m-          <Link to="/register" className="text-primary fw-semibold">Register</Link>[m
[32m+[m[32m          <Link[m
[32m+[m[32m            to="/register"[m
[32m+[m[32m            className="text-primary fw-semibold"[m
[32m+[m[32m          >[m
[32m+[m[32m            Register[m
[32m+[m[32m          </Link>[m
         </p>[m
       </div>[m
     </div>[m
[1mdiff --git a/frontend/src/services/api.js b/frontend/src/services/api.js[m
[1mindex e2058c6..499f6d4 100644[m
[1m--- a/frontend/src/services/api.js[m
[1m+++ b/frontend/src/services/api.js[m
[36m@@ -1,44 +1,56 @@[m
[32m+[m
 import axios from 'axios'[m
 [m
 /**[m
[31m- * Base Axios instance.[m
[31m- * The Vite dev-server proxy forwards /api/* to https://localhost:7004,[m
[31m- * so we only need a relative base URL here.[m
[32m+[m[32m * Shared API client.[m
[32m+[m[32m * Vite forwards /api requests to the ASP.NET Core backend.[m
  */[m
 const api = axios.create({[m
   baseURL: '/api',[m
[31m-  headers: { 'Content-Type': 'application/json' },[m
[32m+[m[32m  headers: {[m
[32m+[m[32m    'Content-Type': 'application/json',[m
[32m+[m[32m  },[m
 })[m
 [m
 /**[m
[31m- * Request interceptor — attaches the JWT from localStorage to every[m
[31m- * outgoing request automatically.[m
[32m+[m[32m * Attach the normal authenticated session token.[m
[32m+[m[32m * Restricted MFA enrollment requests supply their own token.[m
  */[m
 api.interceptors.request.use((config) => {[m
[31m-  const raw = localStorage.getItem('clinic_session')[m
[31m-  if (raw) {[m
[31m-    try {[m
[31m-      const { accessToken } = JSON.parse(raw)[m
[31m-      if (accessToken) {[m
[31m-        config.headers.Authorization = `Bearer ${accessToken}`[m
[32m+[m[32m  if (!config.skipAuthRedirect) {[m
[32m+[m[32m    const raw = localStorage.getItem('clinic_session')[m
[32m+[m
[32m+[m[32m    if (raw) {[m
[32m+[m[32m      try {[m
[32m+[m[32m        const { accessToken } = JSON.parse(raw)[m
[32m+[m
[32m+[m[32m        if (accessToken) {[m
[32m+[m[32m          config.headers.Authorization = `Bearer ${accessToken}`[m
[32m+[m[32m        }[m
[32m+[m[32m      } catch {[m
[32m+[m[32m        // Ignore corrupted session data.[m
       }[m
[31m-    } catch {[m
[31m-      // corrupted entry — ignore, the user will be redirected to login[m
     }[m
   }[m
[32m+[m
   return config[m
 })[m
 [m
 /**[m
[31m- * Response interceptor — on 401, clear the session and redirect to /login.[m
[32m+[m[32m * Handle expired normal authenticated sessions.[m
[32m+[m[32m * Enrollment requests use a separate restricted token.[m
  */[m
 api.interceptors.response.use([m
   (response) => response,[m
   (error) => {[m
[31m-    if (error.response?.status === 401) {[m
[32m+[m[32m    if ([m
[32m+[m[32m      error.response?.status === 401 &&[m
[32m+[m[32m      !error.config?.skipAuthRedirect[m
[32m+[m[32m    ) {[m
       localStorage.removeItem('clinic_session')[m
       window.location.href = '/login'[m
     }[m
[32m+[m
     return Promise.reject(error)[m
   }[m
 )[m
[1mdiff --git a/frontend/src/services/authService.js b/frontend/src/services/authService.js[m
[1mindex 11678fd..a4d02e0 100644[m
[1m--- a/frontend/src/services/authService.js[m
[1m+++ b/frontend/src/services/authService.js[m
[36m@@ -1,3 +1,4 @@[m
[32m+[m
 import api from './api'[m
 [m
 export const authService = {[m
[36m@@ -7,14 +8,29 @@[m [mexport const authService = {[m
   verifyMfa: (challenge) =>[m
     api.post('/auth/mfa/verify', challenge),[m
 [m
[31m-  beginMfaSetup: () =>[m
[31m-    api.post('/auth/mfa/setup'),[m
[32m+[m[32m  // First-time MFA enrollment uses a restricted enrollment token.[m
[32m+[m[32m  beginMfaSetup: (enrollmentToken = null) =>[m
[32m+[m[32m    api.post('/auth/mfa/setup', null, enrollmentToken[m
[32m+[m[32m      ? {[m
[32m+[m[32m          headers: {[m
[32m+[m[32m            Authorization: `Bearer ${enrollmentToken}`,[m
[32m+[m[32m          },[m
[32m+[m[32m          skipAuthRedirect: true,[m
[32m+[m[32m        }[m
[32m+[m[32m      : {}),[m
 [m
   getMfaStatus: () =>[m
     api.get('/auth/mfa/status'),[m
 [m
[31m-  confirmMfaSetup: (code) =>[m
[31m-    api.post('/auth/mfa/confirm', { code }),[m
[32m+[m[32m  confirmMfaSetup: (code, enrollmentToken = null) =>[m
[32m+[m[32m    api.post('/auth/mfa/confirm', { code }, enrollmentToken[m
[32m+[m[32m      ? {[m
[32m+[m[32m          headers: {[m
[32m+[m[32m            Authorization: `Bearer ${enrollmentToken}`,[m
[32m+[m[32m          },[m
[32m+[m[32m          skipAuthRedirect: true,[m
[32m+[m[32m        }[m
[32m+[m[32m      : {}),[m
 [m
   disableMfa: (password, code) =>[m
     api.post('/auth/mfa/disable', { password, code }),[m
[36m@@ -23,15 +39,23 @@[m [mexport const authService = {[m
     api.post('/auth/mfa/recovery-codes/regenerate', { password, code }),[m
 [m
   changePassword: (currentPassword, newPassword, confirmPassword) =>[m
[31m-    api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword }),[m
[32m+[m[32m    api.post('/auth/change-password', {[m
[32m+[m[32m      currentPassword,[m
[32m+[m[32m      newPassword,[m
[32m+[m[32m      confirmPassword,[m
[32m+[m[32m    }),[m
 [m
   forgotPassword: (email) =>[m
     api.post('/auth/forgot-password', { email }),[m
 [m
   resetPassword: (token, newPassword, confirmPassword) =>[m
[31m-    api.post('/auth/reset-password', { token, newPassword, confirmPassword }),[m
[32m+[m[32m    api.post('/auth/reset-password', {[m
[32m+[m[32m      token,[m
[32m+[m[32m      newPassword,[m
[32m+[m[32m      confirmPassword,[m
[32m+[m[32m    }),[m
 [m
[31m-  /** FormData required because doctor registration includes file uploads. */[m
[32m+[m[32m  /** FormData is required because doctor registration includes file uploads. */[m
   register: (formData) =>[m
     api.post('/auth/register', formData, {[m
       headers: { 'Content-Type': 'multipart/form-data' },[m
