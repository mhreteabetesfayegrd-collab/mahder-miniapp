/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// The page may load Telegram's SDK and nothing else, and may not send data anywhere:
// even a compromised dependency could not upload a decrypted vault with fetch/XHR.
const CSP = [
  "default-src 'none'",
  "script-src 'self' https://telegram.org",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' blob: data:",
  "media-src 'self'",
  "object-src blob:",
  "frame-src blob:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')

function cspPlugin(): Plugin {
  return {
    name: 'mahder-csp',
    apply: 'build', // the dev server needs inline scripts and websockets
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
    ],
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), cspPlugin()],
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'node',
  },
})
