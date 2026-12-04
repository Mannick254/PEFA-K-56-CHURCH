import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'path';
import svgr from 'vite-plugin-svgr';
import { visualizer } from 'rollup-plugin-visualizer';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import { createHtmlPlugin } from 'vite-plugin-html';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';

  return {
    plugins: [
      react(),
      legacy({
        targets: ['defaults', 'not IE 11'],
      }),
      svgr({ exportAs: 'ReactComponent' }),
      ViteImageOptimizer(),
      createHtmlPlugin({
        minify: isBuild,
      }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.svg',
          'robots.txt',
          'apple-touch-icon.png',
        ],
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/beta\.ourmanna\.com\/api\/v1\/get/,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'verse-of-the-day-api',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/bible-api\.com\//,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'bible-api',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 30 * 24 * 60 * 60,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
      isBuild &&
        process.env.ANALYZE === 'true' &&
        visualizer({ filename: 'stats.html', template: 'treemap' }),
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 5173,
      open: true,
      cors: {
        origin: ['http://localhost:5173', 'https://www.pefak56church.top'],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
        credentials: true,
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      minify: 'esbuild',
      chunkSizeWarningLimit: 800,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          lyrics_studio: resolve(__dirname, 'public/lyrics-studio.html'),
        },
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            supabase: ['@supabase/supabase-js'],
            motion: ['framer-motion'],
            charting: ['chart.js', 'react-chartjs-2'],
            pdf: ['jspdf', 'jspdf-autotable'],
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      css: {
        modules: {
          classNameStrategy: 'non-scoped',
        },
      },
    },
  };
});