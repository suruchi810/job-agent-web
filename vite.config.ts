import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The website calls /api/..., and Vite passes it on to the FastAPI backend on port 8000.
// Both then look like one address to the browser, so there is no CORS problem.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
