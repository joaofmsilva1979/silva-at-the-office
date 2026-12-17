import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages sert le site sous /jeu-joao/
export default defineConfig({
  base: '/jeu-joao/',
  build: { chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'sprites/*.png', 'install.html'],
      manifest: {
        name: 'Bureau en folie',
        short_name: 'Bureau en folie',
        description: 'Un jeu de plateforme-puzzle avec João.',
        lang: 'fr',
        start_url: '/jeu-joao/',
        scope: '/jeu-joao/',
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
