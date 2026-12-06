/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Production-only CSP <meta>. GitHub Pages cannot send response headers, so this keeps the hosted build
 * under the same policy the launcher sends as a header (frame-ancestors is header-only and cannot go here).
 * It is skipped in dev because the React refresh preamble is an inline script.
 */
const cspMeta = (): Plugin => ({
  name: 'keyflow-csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: [
          "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:",
          "font-src 'self' data:", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
        ].join('; '),
      },
      injectTo: 'head-prepend',
    },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
  ],
})

export default defineConfig({
  plugins: [react(), cspMeta()],
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks: an app-code change no longer invalidates the ~1MB of framework code in the
        // browser cache, and the chunks download in parallel.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\/](react|react-dom|react-router|react-router-dom|scheduler)[\/]/ },
            { name: 'antd', test: /node_modules[\/](antd|@ant-design|@rc-component|rc-[^\/]+|@babel)[\/]/ },
            { name: 'data', test: /node_modules[\/](dexie|i18next|react-i18next|zustand|dayjs)[\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'launcher/**/*.test.ts'],
  },
})
