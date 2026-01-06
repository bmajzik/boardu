import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import { acceptPrivacyPolicy, setupE2EMode } from './helpers/common'

/**
 * PERSISTENCE TESTS - LOCALSTORAGE PERZISZTENCIA TESZTELÉSE
 * ===========================================================
 *
 * Ezek a tesztek ellenőrzik, hogy a beállítások megmaradnak-e:
 * - Nyelv beállítás
 * - Téma beállítás
 * - Privacy Policy elfogadás
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Persistence Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2EMode(page)
  })

  test('Language preference persists after page reload', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    // Nyissuk meg a Settings-et
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton).toBeVisible({ timeout: 10000 })
    await settingsButton.click()

    // Language setting
    const languageOption = page.getByText(REGEX_PATTERNS.SETTINGS_LANGUAGE_EN)
    await expect(languageOption).toBeVisible({ timeout: 10000 })
    await languageOption.click()

    // Váltsunk magyar nyelvre
    const selectContainer = page.locator('.MuiSelect-select').first()
    await expect(selectContainer).toBeVisible({ timeout: 10000 })
    await selectContainer.click()

    const hungarianOption = page.getByRole('option', { name: /hungarian/i })
    await expect(hungarianOption).toBeVisible({ timeout: 10000 })
    await hungarianOption.click()

    // Ellenőrizzük, hogy magyarul jelenik meg
    const hungarianTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_LANGUAGE_HU,
    })
    await expect(hungarianTitle).toBeVisible({ timeout: 10000 })

    console.log('Language changed to Hungarian')

    // RELOAD PAGE
    await page.reload()
    await page.waitForLoadState('networkidle')

    // A Settings menü bezáródik reload után - kattintsunk a SettingsIcon-ra
    const settingsIcon = page
      .locator('button:has(svg[data-testid="SettingsIcon"])')
      .first()
    await expect(settingsIcon).toBeVisible({ timeout: 15000 })
    await settingsIcon.click()

    // Kattintsunk a Language opcióra (most magyar szöveggel)
    const languageOptionHu = page.getByText(REGEX_PATTERNS.SETTINGS_LANGUAGE_HU)
    await expect(languageOptionHu).toBeVisible({ timeout: 10000 })
    await languageOptionHu.click()

    // Ellenőrizzük, hogy MAGYAR MARADT
    const hungarianTitleAfterReload = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_LANGUAGE_HU,
    })
    await expect(hungarianTitleAfterReload).toBeVisible({ timeout: 10000 })

    console.log('✅ Language preference persisted after reload (Hungarian)')
  })

  test('Theme preference persists after page reload', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    // Nyissuk meg a Settings-et
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton).toBeVisible({ timeout: 10000 })
    await settingsButton.click()

    // Theme setting
    const themeOption = page.getByText(REGEX_PATTERNS.SETTINGS_THEME)
    await expect(themeOption).toBeVisible({ timeout: 10000 })
    await themeOption.click()

    // Switch to dark mode
    const themeSwitch = page.locator('input[type="checkbox"]').first()
    await expect(themeSwitch).toBeAttached({ timeout: 10000 })
    await themeSwitch.click()

    // Ellenőrizzük, hogy dark mode be van kapcsolva
    const isDarkModeEnabled = await themeSwitch.isChecked()
    expect(isDarkModeEnabled).toBe(true)

    // Ellenőrizzük a body background color-t
    const bodyElement = page.locator('body')
    const darkBgColor = await bodyElement.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    )
    expect(darkBgColor).toBe('rgb(36, 28, 21)') // Dark mode color

    console.log('Theme changed to dark mode')

    // RELOAD PAGE
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy DARK MODE MARADT (body background color)
    const bodyElementAfterReload = page.locator('body')
    const darkBgColorAfterReload = await bodyElementAfterReload.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    )
    expect(darkBgColorAfterReload).toBe('rgb(36, 28, 21)') // Dark mode color

    console.log('✅ Theme preference persisted after reload (Dark mode)')

    // Opcionálisan: Nyissuk meg a Settings-et és ellenőrizzük a switch-et
    const settingsButton2 = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton2).toBeVisible({ timeout: 10000 })
    await settingsButton2.click()

    const themeOption2 = page.getByText(REGEX_PATTERNS.SETTINGS_THEME)
    await expect(themeOption2).toBeVisible({ timeout: 10000 })
    await themeOption2.click()

    const themeSwitchAfterReload = page
      .locator('input[type="checkbox"]')
      .first()
    const isDarkModeStillEnabled = await themeSwitchAfterReload.isChecked()
    expect(isDarkModeStillEnabled).toBe(true)

    console.log('✅ Theme switch is still checked after reload')
  })

  test('Privacy Policy acceptance persists after page reload', async ({
    page,
  }) => {
    // Navigálás a főoldalra (első látogatás)
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    // Welcome dialog megjelenik (első látogatás)
    const welcomeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    await expect(welcomeHeading).toBeVisible({ timeout: 10000 })

    console.log('Welcome dialog appeared on first visit')

    // Elfogadjuk a Privacy Policy-t
    await acceptPrivacyPolicy(page)

    console.log('Privacy Policy accepted')

    // RELOAD PAGE
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy a Welcome dialog NEM JELENIK MEG újra
    const welcomeHeadingAfterReload = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    const isWelcomeVisible = await welcomeHeadingAfterReload
      .isVisible()
      .catch(() => false)

    expect(isWelcomeVisible).toBe(false)

    console.log('✅ Privacy Policy acceptance persisted after reload')

    // Ellenőrizzük, hogy a játék lista AZONNAL látható (nem kell újra elfogadni)
    const impostorGameCard = page.getByText(REGEX_PATTERNS.GAME_TITLE)
    await expect(impostorGameCard).toBeVisible({ timeout: 10000 })

    console.log('✅ Game list is immediately visible after reload')
  })

  test('Multiple preferences persist together', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    // 1. Váltunk magyar nyelvre
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await settingsButton.click()

    const languageOption = page.getByText(REGEX_PATTERNS.SETTINGS_LANGUAGE_EN)
    await expect(languageOption).toBeVisible({ timeout: 10000 })
    await languageOption.click()

    const selectContainer = page.locator('.MuiSelect-select').first()
    await expect(selectContainer).toBeVisible({ timeout: 10000 })
    await selectContainer.click()

    const hungarianOption = page.getByRole('option', { name: /hungarian/i })
    await expect(hungarianOption).toBeVisible({ timeout: 10000 })
    await hungarianOption.click()

    console.log('Language changed to Hungarian')

    // 2. Visszalépünk a Settings főmenübe (ArrowBackIosNewIcon)
    const backIcon = page
      .locator(
        'button[aria-label*="back"], button:has(svg[data-testid="ArrowBackIosNewIcon"])'
      )
      .first()
    await expect(backIcon).toBeVisible({ timeout: 10000 })
    await backIcon.click()

    // 3. Váltunk dark mode-ra
    const themeOption = page.getByText(/téma beállítása/i) // Magyar szöveg!
    await expect(themeOption).toBeVisible({ timeout: 10000 })
    await themeOption.click()

    const themeSwitch = page.locator('input[type="checkbox"]').first()
    await expect(themeSwitch).toBeAttached({ timeout: 10000 })
    await themeSwitch.click()

    console.log('Theme changed to dark mode')

    // RELOAD PAGE
    await page.reload()
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy MINDKETTŐ MEGMARADT

    // 1. Dark mode megmaradt (body background color)
    const bodyElement = page.locator('body')
    const darkBgColor = await bodyElement.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    )
    expect(darkBgColor).toBe('rgb(36, 28, 21)')

    console.log('✅ Dark mode persisted')

    // 2. Magyar nyelv megmaradt (Settings gomb magyar szöveggel)
    // Sajnos a "Settings" szöveg nem változik, de az app belső nyelvezete igen
    // Kattintsunk a SettingsIcon-ra
    const settingsIcon = page
      .locator('button:has(svg[data-testid="SettingsIcon"])')
      .first()
    await expect(settingsIcon).toBeVisible({ timeout: 15000 })
    await settingsIcon.click()

    const languageOptionHu = page.getByText(REGEX_PATTERNS.SETTINGS_LANGUAGE_HU)
    await expect(languageOptionHu).toBeVisible({ timeout: 10000 })

    console.log('✅ Hungarian language persisted')
    console.log('✅ Both preferences (language + theme) persisted together')
  })
})
