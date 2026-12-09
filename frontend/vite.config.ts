import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/auth': 'http://127.0.0.1:8000',
      '/learning': 'http://127.0.0.1:8000',
      '/dashboard': 'http://127.0.0.1:8000',
      '/users': 'http://127.0.0.1:8000',
      '/experiments': 'http://127.0.0.1:8000',
      '/tutor': 'http://127.0.0.1:8000',
      '/projects': 'http://127.0.0.1:8000',
      '/coding': 'http://127.0.0.1:8000',
      '/documents': 'http://127.0.0.1:8000',
      '/assessments': 'http://127.0.0.1:8000',
      '/research': 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000',
    },
  },
})
