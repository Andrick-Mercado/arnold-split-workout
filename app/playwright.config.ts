import { defineConfig, devices } from '@playwright/test'

// The same production build must work in a subfolder, as on a GitHub project page, and at
// the root of a domain. The Android tests use the first address and the others the second.
const SUBFOLDER = 'http://localhost:4173/arnold-split-workout/'
const ROOT = 'http://localhost:4174/'

const serve = (url: string) => {
  const { port, pathname } = new URL(url)
  return {
    // Vite allows one preview per project unless the lock is bypassed.
    command: `npm run preview -- --port ${port} --strictPort --base ${pathname} --bypass-lock`,
    url,
    reuseExistingServer: !process.env.CI,
  }
}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    actionTimeout: 5_000,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'], baseURL: SUBFOLDER } },
    // Runs in WebKit, the engine behind Safari and every iPhone browser.
    { name: 'iphone', use: { ...devices['iPhone 15'], baseURL: ROOT } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], baseURL: ROOT } },
  ],
  webServer: [serve(SUBFOLDER), serve(ROOT)],
})
