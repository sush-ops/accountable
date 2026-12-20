import { defineConfig, devices } from '@playwright/test'

const E2E_NOW = '2026-06-15T10:00:00'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5183',
    trace: 'on-first-retry',
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
  webServer: [
    {
      command: `uv run uvicorn app.main:app --host 127.0.0.1 --port 8010`,
      url: 'http://127.0.0.1:8010/api/meta',
      reuseExistingServer: false,
      env: {
        ACCOUNTABLE_DB: 'data/e2e.db',
        ACCOUNTABLE_TEST: '1',
        ACCOUNTABLE_NOW: E2E_NOW,
      },
      timeout: 30000,
    },
    {
      command: `npm run dev --workspace frontend -- --port 5183 --no-open`,
      url: 'http://127.0.0.1:5183',
      reuseExistingServer: false,
      env: {
        ACCOUNTABLE_API_PORT: '8010',
        ACCOUNTABLE_NO_OPEN: '1',
      },
      timeout: 30000,
    },
  ],
})
