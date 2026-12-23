import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFile } from 'node:fs/promises';

export default defineConfig(({ mode }) => {
  const configuredBase = loadEnv(mode, process.cwd(), '').VITE_BASE_PATH ?? '/';
  const base = `/${configuredBase.replace(/^\/+|\/+$/g, '')}/`.replace(
    /^\/\/$/,
    '/',
  );
  return {
    base,
    plugins: [
      {
        name: 'annual-review-local-snapshot',
        configureServer(server) {
          server.middlewares.use('/__local/annual-review', (req, res) => {
            if (
              !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
                req.socket.remoteAddress ?? '',
              ) ||
              req.method !== 'GET'
            ) {
              res.statusCode = 403;
              res.end();
              return;
            }
            res.setHeader('Cache-Control', 'no-store');
            void readFile(
              new URL('./.artifacts/annual-review.json', import.meta.url),
              'utf8',
            )
              .then((json) => {
                res.setHeader('Content-Type', 'application/json');
                res.end(json);
              })
              .catch(() => {
                res.statusCode = 404;
                res.end();
              });
          });
        },
      },
      react(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: [
          'favicon.png',
          'pwa-192-v2.png',
          'pwa-512-v2.png',
          'pwa-maskable-512-v2.png',
          'lamp-dimmed.svg',
          'lamp-paused-fixed.svg',
          'lamp-focusing-fixed.svg',
          'notification-actions.js',
        ],
        manifest: {
          name: '友间 · Youjian',
          short_name: '友间',
          description: '和固定好友共享专注状态与时间。',
          lang: 'zh-CN',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#F7F3EA',
          theme_color: '#F7F3EA',
          icons: [
            {
              src: `${base}pwa-192-v2.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-512-v2.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${base}pwa-maskable-512-v2.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['notification-actions.js'],
          navigateFallback: `${base}index.html`,
          navigateFallbackDenylist: [/\/feature-contributors\.html$/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ url }) =>
                ['/auth/v1', '/rest/v1', '/realtime/v1', '/functions/v1'].some(
                  (prefix) => url.pathname.startsWith(prefix),
                ),
              handler: 'NetworkOnly',
              method: 'GET',
            },
          ],
        },
        devOptions: { enabled: false },
      }),
    ],
    build: {
      sourcemap: false,
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem,key,p12,pfx,cer,der}',
          '.npmrc',
          '.yarnrc.yml',
          '**/.git/**',
          '**/.artifacts/**',
        ],
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      exclude: ['e2e/**', 'node_modules/**'],
      coverage: {
        reporter: ['text', 'html'],
      },
    },
  };
});
