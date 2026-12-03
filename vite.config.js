import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('/node_modules/three/')) return 'three'
          if (id.includes('/node_modules/@react-three/drei/')) return 'drei'
          if (id.includes('/node_modules/@react-three/fiber/')) return 'fiber'
          if (id.includes('/node_modules/lucide-react/')) return 'icons'
          if (id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react/') || id.includes('/node_modules/scheduler/')) return 'react-vendor'
          return undefined
        },
      },
    },
  },
})
