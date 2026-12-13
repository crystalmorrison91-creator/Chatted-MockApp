import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          start_url: '/',
          scope: '/',
          name: 'Messenger',
          short_name: 'Messenger',
          description:
            'Interactive 8-app chat suite (Messenger, WhatsApp, Telegram, iMessage, TikTok for iPhone & Android) with smart conversation creator and credit wallet.',
          theme_color: '#0084fe',
          background_color: '#ffffff',
          display: 'standalone',
          orientation: 'portrait-primary',
          shortcuts: [
            { name: 'Messenger (iPhone)', url: '/?app=messenger' },
            { name: 'WhatsApp Business (iPhone)', url: '/?app=whatsapp' },
            { name: 'Telegram (iPhone)', url: '/?app=telegram' },
            { name: 'iMessage (iPhone)', url: '/?app=imessage' },
            { name: 'TikTok Chat (iPhone)', url: '/?app=tiktok' },
            { name: 'WhatsApp (Android)', url: '/?app=whatsapp_android' },
            { name: 'Telegram (Android)', url: '/?app=telegram_android' },
            { name: 'TikTok (Android)', url: '/?app=tiktok_android' }
          ],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: /^\/api\/.*/i,
              handler: 'NetworkOnly'
            }
          ]
        },
        devOptions: {
          enabled: true,
          type: 'module'
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
