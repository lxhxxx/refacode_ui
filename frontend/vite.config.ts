import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 12001,
    host: '0.0.0.0',
    allowedHosts: ['work-2-bqfofzafgguziaht.prod-runtime.all-hands.dev'],
    proxy: {
      '/api': {
        target: process.env.BACKEND_URL || 'http://localhost:12000',
        changeOrigin: true,
      }
    },
    watch: {
      usePolling: true,
    }
  }
})
