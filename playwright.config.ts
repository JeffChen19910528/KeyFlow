import { defineConfig } from '@playwright/test'

// KEYFLOW_BASE_URL lets the same suite run against an already-running instance,
// e.g. the packaged executable (see "Testing the packaged app" in the README).
const external = process.env.KEYFLOW_BASE_URL

export default defineConfig({
  testDir: 'e2e',
  timeout: 30000,
  use: { baseURL: external ?? 'http://localhost:4173' },
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview',
        url: 'http://localhost:4173',
        reuseExistingServer: true,
        timeout: 180000,
      },
})
