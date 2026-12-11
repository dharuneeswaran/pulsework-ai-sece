import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendTarget =
    /^https?:\/\//.test(env.VITE_API_URL || '')
      ? env.VITE_API_URL
      : env.API_PROXY_TARGET || 'http://127.0.0.1:3000'

  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      proxy: {
        "/api": backendTarget,
        "/socket.io": {
          target: backendTarget,
          ws: true,
        },
      },
    },
  }
})
