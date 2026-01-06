import { expect, type Page } from '@playwright/test'

import { REGEX_PATTERNS } from '../fixtures/texts'

/**
 * COMMON HELPER FUNCTIONS - KÖZÖS SEGÉDFÜGGVÉNYEK
 * ==================================================
 *
 * Ezek a függvények minden teszt fájlban használhatók.
 * DRY principle betartása érdekében központosítva vannak.
 */

/**
 * Beállítja az E2E teszt flag-et, hogy az app natív app-ként viselkedjen
 * Ez letiltja a DownloadAppMessage overlay-t és más web-specifikus funkciókat
 * Opcionálisan elfogadja a Privacy Policy-t is
 */
export async function setupE2EMode(
  page: Page,
  options: { acceptPrivacyPolicy?: boolean } = {}
) {
  const { acceptPrivacyPolicy = false } = options

  await page.addInitScript(
    ({ acceptPrivacy }) => {
      window.__E2E_TEST__ = true
      if (acceptPrivacy) {
        localStorage.setItem('privacyPolicyAccepted', 'true')
      }
    },
    { acceptPrivacy: acceptPrivacyPolicy }
  )
}

/**
 * Beállítja, hogy az app web böngészőként viselkedjen
 * Ez engedélyezi a DownloadAppMessage overlay-t és más web-specifikus funkciókat
 * Opcionálisan elfogadja a Privacy Policy-t is
 */
export async function setupWebBrowserMode(
  page: Page,
  options: { acceptPrivacyPolicy?: boolean } = {}
) {
  const { acceptPrivacyPolicy = false } = options

  await page.addInitScript(
    ({ acceptPrivacy }) => {
      window.__E2E_TEST__ = false
      if (acceptPrivacy) {
        localStorage.setItem('privacyPolicyAccepted', 'true')
      }
    },
    { acceptPrivacy: acceptPrivacyPolicy }
  )
}

/**
 * Elfogadja a Privacy Policy welcome dialog-ot ha megjelenik
 */
export async function acceptPrivacyPolicy(page: Page) {
  const welcomeHeading = page.getByRole('heading', {
    name: REGEX_PATTERNS.WELCOME,
  })
  const isWelcomeVisible = await welcomeHeading.isVisible().catch(() => false)

  if (isWelcomeVisible) {
    const privacyCheckbox = page.getByRole('checkbox', {
      name: REGEX_PATTERNS.PRIVACY_POLICY,
    })
    await privacyCheckbox.check()

    const startButton = page.getByRole('button', {
      name: REGEX_PATTERNS.LETS_START,
    })
    await startButton.click()

    await expect(welcomeHeading).not.toBeVisible()
  }
}

/**
 * Session code kinyerése a Game ID szövegből
 */
export async function getSessionCode(page: Page): Promise<string> {
  const gameIdText = await page.getByText(REGEX_PATTERNS.GAME_ID).textContent()
  const sessionCode = gameIdText?.match(/Game ID:\s*([A-Z0-9]+)/i)?.[1] || ''

  if (!sessionCode) {
    throw new Error('Session code not found in Game ID text')
  }

  return sessionCode
}

/**
 * Vár amíg a megadott számú játékos megjelenik a lobby-ban
 */
export async function waitForPlayerCount(
  page: Page,
  count: number,
  timeout = 10000
) {
  await expect(
    page.getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(count))
  ).toBeVisible({
    timeout,
  })
}

/**
 * Játékos csatlakoztatása egy session-höz
 */
export async function joinSession(
  page: Page,
  sessionCode: string,
  playerName: string
) {
  await setupE2EMode(page)
  await page.goto(`/in-game/impostor?s=${sessionCode}`)
  await page.waitForLoadState('networkidle')
  await acceptPrivacyPolicy(page)

  const nameInput = page.getByRole('textbox').first()
  await nameInput.fill(playerName)

  const startButton = page.getByRole('button', {
    name: REGEX_PATTERNS.START_GAME,
  })
  await startButton.click()
}

/**
 * Játék létrehozása és lobby-ba jutás
 */
export async function createGame(page: Page, playerName: string) {
  await setupE2EMode(page)
  await page.goto('/game/impostor')
  await page.waitForLoadState('networkidle')
  await acceptPrivacyPolicy(page)

  const createButton = page.getByRole('button', {
    name: REGEX_PATTERNS.CREATE_GAME,
  })
  await createButton.click()

  await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

  const nameInput = page.getByRole('textbox').first()
  await nameInput.fill(playerName)

  const startButton = page.getByRole('button', {
    name: REGEX_PATTERNS.START_GAME,
  })
  await startButton.click()
}

/**
 * Exit dialog megerősítése és home page-re navigálás
 */
export async function exitGame(page: Page) {
  const closeButton = page.locator('button[aria-label*="close"]').first()
  await closeButton.click()

  const exitConfirmDialog = page.getByText(REGEX_PATTERNS.EXIT_CONFIRMATION)
  await expect(exitConfirmDialog).toBeVisible({ timeout: 5000 })

  const exitButton = page.getByRole('button', {
    name: REGEX_PATTERNS.EXIT,
  })
  await expect(exitButton).toBeVisible({ timeout: 5000 })
  await exitButton.click()

  await page.waitForURL('/', { timeout: 10000 })
  await expect(page).toHaveURL('/')
}

/**
 * Vár amíg egy elem megjelenik (custom waitFor wrapper)
 */
export async function waitForElement(
  page: Page,
  selector: string,
  timeout = 10000
) {
  await page.waitForSelector(selector, { state: 'visible', timeout })
}

/**
 * Vár amíg egy feltétel teljesül (替代 waitForTimeout használata)
 */
export async function waitUntil(
  callback: () => Promise<boolean>,
  options: { timeout?: number; interval?: number } = {}
) {
  const { timeout = 10000, interval = 100 } = options
  const startTime = Date.now()

  while (Date.now() - startTime < timeout) {
    if (await callback()) {
      return true
    }
    await new Promise((resolve) => setTimeout(resolve, interval))
  }

  throw new Error(`waitUntil timeout after ${timeout}ms - condition not met`)
}
