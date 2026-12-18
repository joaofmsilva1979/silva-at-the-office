import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages sert le site sous /silva-au-bureau/
export default defineConfig({
  base: '/silva-au-bureau/',
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'sprites/*.png', 'install.html'],
      manifest: {
        name: 'Silva au bureau',
        short_name: 'Silva au bureau',
        description: 'Un jeu de plateforme-puzzle avec João.',
        lang: 'fr',
        start_url: '/silva-au-bureau/',
        scope: '/silva-au-bureau/',
        display: 'fullscreen',
        orientation: 'portrait',
        background_color: '#172040',
        theme_color: '#172040',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
