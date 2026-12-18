import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Share pages and their preview images are served by the API (with per-report meta tags).
// In production Vercel forwards these paths; in development Vite does.
const api = process.env.VITE_API_URL ?? 'http://localhost:4000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '^/r/[^/]+/?$': api,
      '^/og/': api,
    },
  },
})
