import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `base: './'` hace que dist/ funcione igual servido por HTTP que cargado desde
// file:// dentro de Electron (la ventana principal y el popover de la barra de menú).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { host: true, port: 5173 },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
})
