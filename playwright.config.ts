import { defineConfig, devices } from '@playwright/test'

/**
 * PLAYWRIGHT CONFIG - E2E TESZTEK KONFIGURÁCIÓJA
 * ================================================
 *
 * RedwoodJS-kompatibilis Playwright konfiguráció.
 *
 * FONTOS BEÁLLÍTÁSOK:
 * ===================
 * - baseURL: http://localhost:8910 (RedwoodJS dev server)
 * - Futtatás előtt: yarn rw dev (dev server indítása)
 * - Tesztfájlok: e2e/[all].spec.ts
 * - Böngészők: Chromium, Firefox, WebKit
 *
 * HASZNÁLAT:
 * ==========
 * - yarn playwright test (összes teszt futtatása)
 * - yarn playwright test --ui (UI mode - interaktív)
 * - yarn playwright test --headed (látható böngészőben)
 * - yarn playwright test --debug (debug mode)
 * - yarn playwright codegen (teszt generálás)
 */

export default defineConfig({
  // Tesztfájlok elérési útja
  testDir: './e2e',

  // Futtatás párhuzamosan
  fullyParallel: true,

  // Sikertelen tesztek újrapróbálása (CI-n 2x)
  retries: process.env.CI ? 2 : 0,

  // Worker-ek száma (párhuzamos futtatáshoz)
  workers: process.env.CI ? 1 : undefined,

  // Reporter konfigurációja
  reporter: [['html', { outputFolder: 'playwright-report' }], ['list']],

  // Közös beállítások minden teszthez
  use: {
    // Base URL (RedwoodJS dev server)
    baseURL: 'http://localhost:8910',

    // Trace gyűjtése sikertelen teszteknél
    trace: 'on-first-retry',

    // Screenshot sikertelen teszteknél
    screenshot: 'only-on-failure',

    // Video sikertelen teszteknél
    video: 'retain-on-failure',
  },

  // Projektek (böngészők)
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    // Mobile viewports (opcionális)
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },
  ],

  // Web Server konfiguráció (opcionális - auto-start dev server)
  // MEGJEGYZÉS: Most nem használjuk, mert manuálisan indítjuk a dev server-t
  // webServer: {
  //   command: 'yarn rw dev',
  //   url: 'http://localhost:8910',
  //   reuseExistingServer: !process.env.CI,
  //   timeout: 120000,
  // },
})
