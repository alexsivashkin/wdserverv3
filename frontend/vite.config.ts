import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/state': 'http://localhost:8080',
      '/login': 'http://localhost:8080',
      '/devices': 'http://localhost:8080',
      '/device': 'http://localhost:8080',
      '/user': 'http://localhost:8080',
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, '..', 'web'),
    emptyOutDir: true,
  },
})