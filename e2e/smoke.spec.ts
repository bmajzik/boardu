import { test, expect } from '@playwright/test'

import { TEXTS, REGEX_PATTERNS } from './fixtures/texts'
import { acceptPrivacyPolicy, setupE2EMode } from './helpers/common'

/**
 * SMOKE TESTS - ALAPVETŐ MŰKÖDÉS ELLENŐRZÉSE
 * ===========================================
 *
 * Ezek a tesztek az alkalmazás alapvető működését ellenőrzik:
 * - HomePage betöltődik
 * - Játék lista megjelenik
 * - Navigáció működik
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Smoke Tests', () => {
  // Minden teszt előtt: E2E mód beállítása (natív app szimuláció)
  test.beforeEach(async ({ page }) => {
    await setupE2EMode(page)
  })

  test('HomePage loads successfully', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg, hogy a HomePage betöltődjön
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy a page title helyes-e (RedwoodJS default)
    await expect(page).toHaveTitle(/Redwood App/)

    // Privacy Policy elfogadása
    await acceptPrivacyPolicy(page)

    // Ellenőrizzük, hogy a játék lista megjelenik-e
    // Keresünk egy heading-et vagy text-et, ami tartalmazza a játék címét
    const impostorGameCard = page.getByText(TEXTS.GAME_TITLE)
    await expect(impostorGameCard).toBeVisible({ timeout: 10000 })
  })

  test('Can navigate to Impostor game page', async ({ page }) => {
    // Direkt navigálás az Impostor game page-re
    // (Egyszerűbb mint a kártyára kattintás - browser-agnostic)
    await page.goto('/game/impostor')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása (ha megjelenik)
    const welcomeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    const isWelcomeVisible = await welcomeHeading.isVisible().catch(() => false)
    if (isWelcomeVisible) {
      await acceptPrivacyPolicy(page)
    }

    // Ellenőrizzük, hogy az Impostor game page-en vagyunk
    await expect(page).toHaveURL(/\/game\/impostor/)

    // Ellenőrizzük, hogy megjelenik a create game gomb
    const createGameButton = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await expect(createGameButton).toBeVisible({ timeout: 10000 })
  })

  test('Can create new session', async ({ page }) => {
    // Navigálás az Impostor game page-re
    await page.goto('/game/impostor')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása (ha még nem fogadtuk el)
    const welcomeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    const isWelcomeVisible = await welcomeHeading.isVisible().catch(() => false)
    if (isWelcomeVisible) {
      await acceptPrivacyPolicy(page)
    }

    // Keressük meg és kattintsuk meg a "Create a game" gombot
    const createButton = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    // Várjuk meg, hogy új URL-re navigáljon (/in-game/impostor)
    await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

    // Ellenőrizzük, hogy az in-game page-en vagyunk
    const url = page.url()
    expect(url).toMatch(/\/in-game\/impostor/)

    // Ellenőrizzük, hogy a név input mező megjelenik
    const nameInput = page.getByRole('textbox').first()
    await expect(nameInput).toBeVisible({ timeout: 10000 })
  })

  test('Privacy Policy link opens and shows content', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Várjuk meg a Welcome dialógust
    const welcomeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    await expect(welcomeHeading).toBeVisible({ timeout: 10000 })

    // Keressük meg a Privacy Policy linket
    const privacyPolicyLink = page.getByRole('link', {
      name: REGEX_PATTERNS.PRIVACY_POLICY,
    })
    await expect(privacyPolicyLink).toBeVisible()

    // Kattintsunk a Privacy Policy linkre
    await privacyPolicyLink.click()

    // Ellenőrizzük, hogy a Privacy Policy tartalom megjelent
    // A "Privacy Policy" cím jelenléte bizonyítja, hogy a link működik
    const privacyPolicyTitle = page.getByText(TEXTS.PRIVACY_POLICY_TITLE, {
      exact: true,
    })
    await expect(privacyPolicyTitle).toBeVisible({ timeout: 10000 })

    // SUCCESS: A Privacy Policy link működik és a tartalom megjelenik!
  })

  test('Language switching works correctly', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása
    await acceptPrivacyPolicy(page)

    // Keressük meg és kattintsunk a Settings gombra
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton).toBeVisible({ timeout: 10000 })
    await settingsButton.click()

    // Ellenőrizzük, hogy a "Settings" szöveg megjelenik (heading formátumban)
    const settingsTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsTitle).toBeVisible({ timeout: 10000 })

    // Kattintsunk a Language setting opcióra
    const languageOption = page.getByText(REGEX_PATTERNS.SETTINGS_LANGUAGE_EN)
    await expect(languageOption).toBeVisible({ timeout: 10000 })
    await languageOption.click()

    // ============================================
    // 1. SWITCH TO HUNGARIAN
    // ============================================
    // Keressük meg a select-et a dropdown ikon mellett lévő szöveg alapján
    // MUI Select: kattinthatunk a "English" feliratra vagy a select konténerre
    const selectContainer = page.locator('.MuiSelect-select').first()
    await expect(selectContainer).toBeVisible({ timeout: 10000 })
    await selectContainer.click()

    // Magyar opció kiválasztása
    // A nyelvek nevei a JELENLEG kiválasztott nyelven jelennek meg
    // Mivel angolul vagyunk, a "Hungarian" lesz látható
    const hungarianOption = page.getByRole('option', { name: /hungarian/i })
    await expect(hungarianOption).toBeVisible({ timeout: 10000 })
    await hungarianOption.click()

    // Ellenőrizzük, hogy a cím magyarul jelenik meg (heading formában)
    const hungarianTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_LANGUAGE_HU,
    })
    await expect(hungarianTitle).toBeVisible({ timeout: 10000 })

    // ============================================
    // 2. SWITCH TO DANISH
    // ============================================
    // MUI Select újra megnyitása
    await selectContainer.click()

    // Dán opció kiválasztása
    // Most magyarul vagyunk, így a "Dán" lesz látható
    const danishOption = page.getByRole('option', { name: /dán/i })
    await expect(danishOption).toBeVisible({ timeout: 10000 })
    await danishOption.click()

    // Ellenőrizzük, hogy a cím dánul jelenik meg (heading formában)
    const danishTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_LANGUAGE_DA,
    })
    await expect(danishTitle).toBeVisible({ timeout: 10000 })

    // ============================================
    // 3. SWITCH BACK TO ENGLISH
    // ============================================
    // MUI Select újra megnyitása
    await selectContainer.click()

    // Angol opció kiválasztása
    // Most dánul vagyunk, így az "Engelsk" lesz látható
    const englishOption = page.getByRole('option', { name: /engelsk/i })
    await expect(englishOption).toBeVisible({ timeout: 10000 })
    await englishOption.click()

    // Ellenőrizzük, hogy a cím angolul jelenik meg (heading formában)
    const englishTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_LANGUAGE_EN,
    })
    await expect(englishTitle).toBeVisible({ timeout: 10000 })

    // SUCCESS: A nyelv váltás működik helyesen!
  })

  test('Theme switching works correctly', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása
    await acceptPrivacyPolicy(page)

    // Keressük meg és kattintsunk a Settings gombra
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton).toBeVisible({ timeout: 10000 })
    await settingsButton.click()

    // Ellenőrizzük, hogy a "Settings" szöveg megjelenik (heading formátumban)
    const settingsTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsTitle).toBeVisible({ timeout: 10000 })

    // Kattintsunk a Theme setting opcióra
    const themeOption = page.getByText(REGEX_PATTERNS.SETTINGS_THEME)
    await expect(themeOption).toBeVisible({ timeout: 10000 })
    await themeOption.click()

    // Ellenőrizzük, hogy a heading magyarul jelenik meg a Theme view-ban
    const themeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_THEME,
    })
    await expect(themeHeading).toBeVisible({ timeout: 10000 })

    // Keressük meg a Theme switch-et
    // A Switch komponens egy input[type="checkbox"] elemet tartalmaz
    const themeSwitch = page.locator('input[type="checkbox"]').first()
    await expect(themeSwitch).toBeAttached({ timeout: 10000 })

    // Ellenőrizzük, hogy alapból nincs bekapcsolva (light mode)
    const isInitiallyChecked = await themeSwitch.isChecked()
    expect(isInitiallyChecked).toBe(false)

    // ============================================
    // 1. SWITCH TO DARK MODE
    // ============================================
    // Kattintsunk a switch-re a dark mode bekapcsolásához
    await themeSwitch.click()

    // Ellenőrizzük, hogy a switch be van kapcsolva (dark mode)
    const isDarkModeEnabled = await themeSwitch.isChecked()
    expect(isDarkModeEnabled).toBe(true)

    // Ellenőrizzük, hogy a dark mode ténylegesen be van kapcsolva
    // A body background-color-ját ellenőrizzük (dark mode: #241C15, light mode: #E2C7A6)
    const bodyElement = page.locator('body')
    const darkBgColor = await bodyElement.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    )
    // A dark mode háttérszíne rgb(36, 28, 21) = #241C15
    expect(darkBgColor).toBe('rgb(36, 28, 21)')

    // ============================================
    // 2. SWITCH BACK TO LIGHT MODE
    // ============================================
    // Kattintsunk a switch-re a light mode visszaállításához
    await themeSwitch.click()

    // Ellenőrizzük, hogy a switch nincs bekapcsolva (light mode)
    const isLightModeEnabled = await themeSwitch.isChecked()
    expect(isLightModeEnabled).toBe(false)

    // Ellenőrizzük, hogy a light mode ténylegesen be van kapcsolva
    // A body background-color-ját ellenőrizzük (light mode: #E2C7A6)
    const lightBgColor = await bodyElement.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    )
    // A light mode háttérszíne rgb(226, 199, 166) = #E2C7A6
    expect(lightBgColor).toBe('rgb(226, 199, 166)')

    // SUCCESS: A téma váltás működik helyesen!
  })

  test('Contact settings displays correctly and can be closed', async ({
    page,
  }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása
    await acceptPrivacyPolicy(page)

    // Keressük meg és kattintsunk a Settings gombra
    const settingsButton = page.getByRole('button', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsButton).toBeVisible({ timeout: 10000 })
    await settingsButton.click()

    // Ellenőrizzük, hogy a "Settings" szöveg megjelenik (heading formátumban)
    const settingsTitle = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS,
    })
    await expect(settingsTitle).toBeVisible({ timeout: 10000 })

    // Kattintsunk a Contact setting opcióra
    const contactOption = page.getByText(REGEX_PATTERNS.SETTINGS_CONTACT)
    await expect(contactOption).toBeVisible({ timeout: 10000 })
    await contactOption.click()

    // Ellenőrizzük, hogy a "Contact" heading megjelenik
    const contactHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.SETTINGS_CONTACT,
    })
    await expect(contactHeading).toBeVisible({ timeout: 10000 })

    // Ellenőrizzük, hogy a contact description szöveg megjelenik
    const contactDescription = page.getByText(
      REGEX_PATTERNS.CONTACT_DESCRIPTION
    )
    await expect(contactDescription).toBeVisible({ timeout: 10000 })

    // Ellenőrizzük, hogy az email cím megjelenik és helyes
    const emailLink = page.getByRole('link', {
      name: TEXTS.CONTACT_EMAIL,
    })
    await expect(emailLink).toBeVisible({ timeout: 10000 })

    // Ellenőrizzük, hogy az email link href attribútuma helyes
    const emailHref = await emailLink.getAttribute('href')
    expect(emailHref).toBe(`mailto:${TEXTS.CONTACT_EMAIL}`)

    // ============================================
    // SETTINGS MODAL BEZÁRÁSA
    // ============================================
    // Keressük meg a "Close" gombot
    const closeButton = page.getByRole('button', {
      name: /close/i,
    })
    await expect(closeButton).toBeVisible({ timeout: 10000 })
    await closeButton.click()

    // Ellenőrizzük, hogy a Settings heading már nem látható
    await expect(settingsTitle).not.toBeVisible()

    // SUCCESS: A Contact beállítás helyes és a modal bezárható!
  })

  test('Coming Soon badge appears on upcoming games', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')

    // Várjuk meg a betöltést
    await page.waitForLoadState('networkidle')

    // Privacy Policy elfogadása
    await acceptPrivacyPolicy(page)

    // Ellenőrizzük, hogy legalább egy "Coming Soon" vagy "Hamarosan" szöveg megjelenik
    // (attól függően, milyen nyelven van az alkalmazás)
    const comingSoonText = page.getByText(/coming soon|hamarosan/i).first()
    await expect(comingSoonText).toBeVisible({ timeout: 10000 })

    // SUCCESS: A "Hamarosan" jelzés megjelenik a kiadatlan játékokon!
  })
})
