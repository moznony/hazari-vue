import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const adsenseBuildOnlyPlugin = () => ({
  name: 'adsense-build-only',
  apply: 'build',
  transformIndexHtml() {
    return [
      {
        tag: 'script',
        attrs: {
          async: true,
          src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8442554842379041',
          crossorigin: 'anonymous',
        },
        injectTo: 'head',
      },
    ]
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), adsenseBuildOnlyPlugin()],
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
