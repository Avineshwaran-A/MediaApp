import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react({
      // Babel-based transform — kept for maximum plugin compatibility.
      // To switch to the faster OXC-based transform, replace with:
      //   import reactOxc from '@vitejs/plugin-react-oxc'
      //   and change this line to: reactOxc()
    }),
  ],

  server: {
    port: 5173,
    // Improve HMR reliability on Linux (inotify watcher)
    watch: {
      usePolling: false,
    },
  },

  build: {
    // Target modern browsers — enables smaller output via native ES modules
    target: 'es2020',
    // Raise the chunk-size warning threshold slightly (default 500kb is very tight)
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // Split vendor chunks for better long-term browser caching
        manualChunks: {
          react:    ['react', 'react-dom'],
          router:   ['react-router-dom'],
          firebase: ['firebase/app', 'firebase/auth'],
          axios:    ['axios'],
        },
      },
    },
  },
})
