import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Base must match your GitHub Pages repo name, e.g. https://<user>.github.io/teacher/
export default defineConfig({
  base: '/teacher/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Teacher',
        short_name: 'Teacher',
        description: 'Capture, organize, and teach from lessons, presentations, discussion prompts, and reference notes.',
        theme_color: '#1A1A1A',
        background_color: '#F6F6F4',
        display: 'standalone',
        start_url: '/teacher/',
        scope: '/teacher/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
  ],
})
