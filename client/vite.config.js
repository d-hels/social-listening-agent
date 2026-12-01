import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // During development, forward /api requests to the Express server,
    // so the React code can call fetch('/api/...') the same way in dev and production.
    proxy: {
      '/api': 'https://social-listening-agent-7ohe.vercel.app',
    },
  },
})
