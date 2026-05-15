import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const isPages = process.env.GITHUB_PAGES === 'true'

export default defineConfig({
  base: isPages ? '/meridian/' : '/',
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
