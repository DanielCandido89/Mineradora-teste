import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    // Chamadas para /api vão para o backend (evita problemas de CORS em desenvolvimento)
    proxy: { '/api': 'http://localhost:3333' },
  },
})
