import path from "path"
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, process.cwd(), '')

  return {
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
          target: env.BACKEND_URL || 'http://localhost:12000',
          changeOrigin: true,
        }
      },
      watch: {
        usePolling: true,
      }
    }
  }
})
