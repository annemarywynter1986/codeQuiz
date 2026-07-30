import { defineConfig, devices } from '@playwright/test';

/**
 * These specs drive the app through Expo's web target (react-native-web), which
 * runs the same screens, router, and store as the native build. They cover
 * application logic and flows — they cannot cover native-only behaviour such as
 * SF Symbols, haptics, or the native tab bar. The Appium suite in `e2e/appium`
 * covers the app running as a real iOS binary.
 */
const PORT = Number(process.env.WEB_PORT ?? 8082);
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './e2e/playwright',
  // The store is per-browser-context, so specs cannot share one; each file gets
  // a clean slate but tests within a file run in order where they build state.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 60_000,
  expect: { timeout: 15_000 },

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Metro's first compile is slow; give navigation room.
    navigationTimeout: 90_000,
  },

  projects: [
    {
      name: 'mobile-web',
      use: { ...devices['iPhone 15'] },
    },
  ],

  webServer: {
    command: `npx expo start --web --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 300_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
