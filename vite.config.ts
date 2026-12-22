import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

const BASE_PATH = '/muslimah_app/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // globPatterns below already covers icons/* and safa-logo.svg; leaving includeAssets empty avoids duplicate precache entries.
      includeAssets: [],
      manifest: {
        id: BASE_PATH,
        name: 'Safa: Ruang Harian Muslimah',
        short_name: 'Safa',
        description:
          'Aplikasi harian Muslimah untuk merencanakan ibadah, dzikir, keuangan rumah tangga, dapur, usaha rumahan, dan catatan kajian secara offline maupun cloud.',
        lang: 'id',
        dir: 'ltr',
        start_url: BASE_PATH,
        scope: BASE_PATH,
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'portrait-primary',
        background_color: '#F7F3EC',
        theme_color: '#F7F3EC',
        categories: ['lifestyle', 'productivity', 'finance'],
        icons: [
          {
            src: `${BASE_PATH}icons/icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: `${BASE_PATH}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: `${BASE_PATH}icons/icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: "Dzikir & Al-Qur'an",
            short_name: 'Dzikir',
            url: `${BASE_PATH}ibadah`,
            icons: [{ src: `${BASE_PATH}icons/icon-192.png`, sizes: '192x192', type: 'image/png' }]
          },
          {
            name: 'Catat Keuangan',
            short_name: 'Keuangan',
            url: `${BASE_PATH}keuangan`,
            icons: [{ src: `${BASE_PATH}icons/icon-192.png`, sizes: '192x192', type: 'image/png' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        navigateFallback: `${BASE_PATH}index.html`,
        navigateFallbackDenylist: [/\/sw\.js$/, /\/workbox-.*\.js$/, /\/manifest\.webmanifest$/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'safa-google-fonts',
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
});
