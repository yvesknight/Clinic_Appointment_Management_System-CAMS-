import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward all /api calls to the ASP.NET Core backend during development
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://clinic-appointment-management-system.runasp.net',
        changeOrigin: true,
        secure: false,
      },
      // Doctor profile pictures and certificates are served as static files by the API.
      '/uploads': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://clinic-appointment-management-system.runasp.net',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
