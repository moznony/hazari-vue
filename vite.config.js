import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// Ezoic standalone scripts stay disabled while the site is unapproved (reapply 3/22/2027)
// so players don't get hit with cookie consent popups or extra script weight for $0.00.
// Set VITE_EZOIC_ENABLED=true when re-enabling after approval.
const ezoicBuildOnlyPlugin = () => ({
  name: 'ezoic-build-only',
  apply: 'build',
  transformIndexHtml() {
    if (process.env.VITE_EZOIC_ENABLED !== 'true') {
      return []
    }
    return [
      {
        tag: 'script',
        attrs: {
          'data-cfasync': 'false',
          src: 'https://cmp.gatekeeperconsent.com/min.js',
        },
        injectTo: 'head-prepend',
      },
      {
        tag: 'script',
        attrs: {
          'data-cfasync': 'false',
          src: 'https://the.gatekeeperconsent.com/cmp.min.js',
        },
        injectTo: 'head-prepend',
      },
      {
        tag: 'script',
        attrs: {
          async: true,
          src: '//www.ezojs.com/ezoic/sa.min.js',
        },
        injectTo: 'head-prepend',
      },
      {
        tag: 'script',
        children: 'window.ezstandalone = window.ezstandalone || {}; ezstandalone.cmd = ezstandalone.cmd || [];',
        injectTo: 'head-prepend',
      },
      {
        tag: 'script',
        attrs: {
          src: '//ezoicanalytics.com/analytics.js',
        },
        injectTo: 'head-prepend',
      },
    ]
  },
})

// Monetag production tags for verified site www.score1k.xyz (ID 3306692):
// - Push Notifications zone 12543616 (uses /sw.js with 3nbf4.com)
// - In-Page Push (Banner) zone 12543621 (gentle toast, no popunders/redirects)
const monetagBuildOnlyPlugin = () => ({
  name: 'monetag-build-only',
  apply: 'build',
  transformIndexHtml() {
    return [
      {
        tag: 'script',
        attrs: {
          src: 'https://5gvci.com/act/files/tag.min.js?z=12543616',
          'data-cfasync': 'false',
          async: true,
        },
        injectTo: 'head',
      },
      {
        tag: 'script',
        children:
          "(function(s){s.dataset.zone='12543621',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))",
        injectTo: 'head',
      },
    ]
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    monetagBuildOnlyPlugin(),
    ezoicBuildOnlyPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: false,
      },
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        name: 'Hazari Score Tracker & Play',
        short_name: 'Hazari',
        description:
          'Track Hazari card game scores, read complete rules & strategy guides, play solo vs AI bots, or create private token friend rooms with group chat.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#060b14',
        theme_color: '#050911',
        categories: ['games', 'entertainment'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/ws/,
          /^\/health/,
          /^\/sw\.js$/,
          /^\/ads\.txt$/,
          /^\/robots\.txt$/,
          /^\/sitemap\.xml$/,
          /^\/google[a-z0-9]+\.html$/,
        ],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/preview.png', '**/favicon1.svg', '**/icons.svg', '**/google*.html'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    host: true,
    proxy: {
      '/ws': {
        target: 'ws://127.0.0.1:8787',
        ws: true,
      },
    },
  },
})
