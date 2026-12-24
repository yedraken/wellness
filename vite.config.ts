import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const single = mode === 'single'; // one self-contained HTML file, for previews
  return {
    base: './',
    plugins: [
      react(), tailwindcss(),
      single ? [viteSingleFile(), { name: 'preview-head', transformIndexHtml: (h: string) => h.replace(/<link rel="icon"[^>]*>/, '').replace('</title>', '</title>\n    <meta name="claude:search" content="Clickable preview of Wellness, a gym and wellness tracker with made-up data. Start a workout, log sets, open any exercise to see it move, follow a stretching or yoga routine, play focus music, study with a timer, breathe, and log water and food. No reminders in the preview. The week is drawn as a barbell loaded with coloured plates, on dark rubber gym flooring." />') }] : VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: ['icon.svg'],
        manifest: {
          name: 'Wellness', short_name: 'Wellness', description: 'Train with the kit you have. Breathe, eat and keep track.',
          theme_color: '#23282C', background_color: '#E6EAEC', display: 'standalone', start_url: './', scope: './',
          icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
        },
        workbox: { navigateFallback: 'index.html', globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], importScripts: ['notify-sw.js'],
          // Music is big, so each piece is kept the first time it's played rather than all of it up front.
          runtimeCaching: [{ urlPattern: /\/music\/.*\.webm$/, handler: 'CacheFirst', options: { cacheName: 'music', expiration: { maxEntries: 260 }, cacheableResponse: { statuses: [200] } } }] },
      }),
    ],
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0') },
    build: { target: 'es2022', outDir: single ? 'dist-single' : 'dist' },
    test: { environment: 'node', include: ['tests/**/*.test.ts'] },
  };
});
