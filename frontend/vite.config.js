import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = env.VITE_API_URL || '/api'
  const configuredTarget =
    /^https?:\/\//.test(apiUrl)
      ? apiUrl.replace(/\/api\/?$/, '')
      : env.API_PROXY_TARGET || 'http://127.0.0.1:3000'

  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      proxy: {
        "/api": configuredTarget,
        "/socket.io": {
          target: configuredTarget,
          ws: true,
        },
      },
    },
  }
})
