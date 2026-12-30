import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // three and Rapier are heavy, but they are only downloaded on entering the 3D.
  build: { chunkSizeWarningLimit: 2500 },
})
