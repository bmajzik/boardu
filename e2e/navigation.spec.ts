import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  acceptPrivacyPolicy,
  createGame,
  getSessionCode,
  joinSession,
  setupE2EMode,
  waitForPlayerCount,
} from './helpers/common'

/**
 * NAVIGATION & ROUTING TESTS - NAVIGÁCIÓ ÉS URL KEZELÉS TESZTELÉSE
 * ===================================================================
 *
 * Ezek a tesztek a navigációs és routing funkciókat ellenőrzik:
 * - Browser back button működés
 * - NotFoundPage megjelenítés érvénytelen URL-ekre
 * - Browser refresh játék állapot megőrzés
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Navigation & Routing Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2EMode(page)
  })

  test('Browser back button works correctly from game page', async ({
    page,
  }) => {
    // Navigálás a főoldalra
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    // Ellenőrizzük, hogy a főoldalon vagyunk
    const impostorGameCard = page.getByText(REGEX_PATTERNS.GAME_TITLE)
    await expect(impostorGameCard).toBeVisible({ timeout: 10000 })

    console.log('HomePage loaded')

    // Navigálás az Impostor játék oldalra
    await page.goto('/game/impostor')
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy a játék oldalon vagyunk
    const createButton = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await expect(createButton).toBeVisible({ timeout: 10000 })

    console.log('GamePage loaded')

    // Browser back button
    await page.goBack()
    await page.waitForLoadState('networkidle')

    // Ellenőrizzük, hogy visszajutottunk a főoldalra
    const impostorGameCardAfterBack = page.getByText(REGEX_PATTERNS.GAME_TITLE)
    await expect(impostorGameCardAfterBack).toBeVisible({ timeout: 10000 })

    // Ellenőrizzük, hogy a Create Game gomb NINCS látható (mert nem a játék oldalon vagyunk)
    const createButtonAfterBack = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await expect(createButtonAfterBack).not.toBeVisible()

    console.log('✅ Browser back button works correctly')
  })

  test('404 page displays and navigates back to HomePage', async ({ page }) => {
    // Navigálás a /404 URL-re
    await page.goto('/404')
    await page.waitForLoadState('networkidle')

    // Először a Welcome dialog jelenik meg - fogadjuk el
    await acceptPrivacyPolicy(page)

    // Most már a 404 oldal meg kell jelenjen
    const notFoundHeading = page.getByRole('heading', { name: /404/i })
    await expect(notFoundHeading).toBeVisible({ timeout: 10000 })

    console.log('✅ 404 heading is visible')

    // Ellenőrizzük a 404 oldal szövegét
    const notFoundText = page.getByText(/where did this go now/i)
    await expect(notFoundText).toBeVisible({ timeout: 10000 })

    console.log('✅ 404 page text is visible')

    // Ellenőrizzük, hogy a "Back to games" gomb megjelenik
    const backButton = page.getByRole('button', { name: /back to games/i })
    await expect(backButton).toBeVisible({ timeout: 10000 })

    console.log('✅ Back to games button is visible')

    // Kattintsunk a "Back to games" gombra
    await backButton.click()
    await page.waitForLoadState('networkidle')

    // Welcome dialog vagy game lista kell megjelenjen
    const welcomeHeading = page.getByRole('heading', {
      name: REGEX_PATTERNS.WELCOME,
    })
    const isWelcomeVisible = await welcomeHeading.isVisible().catch(() => false)

    if (isWelcomeVisible) {
      await acceptPrivacyPolicy(page)
    }

    // Most már a game lista látható kell legyen
    const impostorGameCard = page.getByText(REGEX_PATTERNS.GAME_TITLE)
    await expect(impostorGameCard).toBeVisible({ timeout: 15000 })

    console.log('✅ Successfully navigated back to games from 404 page')
  })

  test('Browser refresh maintains game state in lobby', async ({ browser }) => {
    test.setTimeout(60000)

    // Két játékos context
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()

    try {
      // PLAYER 1: Játék létrehozása
      await createGame(player1, 'Host Player')

      // Session code kinyerése
      const sessionCode = await getSessionCode(player1)

      expect(sessionCode).toBeTruthy()
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás
      await joinSession(player2, sessionCode, 'Guest Player')

      // Ellenőrizzük, hogy 2 játékos van
      await waitForPlayerCount(player1, 2)

      console.log('2 players in lobby')

      // PLAYER 1: Browser refresh
      await player1.reload()
      await player1.waitForLoadState('networkidle')

      // Ellenőrizzük, hogy PLAYER 1 VISSZAKERÜLT A LOBBYBA
      // Session code továbbra is látható
      const sessionCodeAfterReload = await getSessionCode(player1)

      expect(sessionCodeAfterReload).toBe(sessionCode)

      console.log('✅ Session code remained the same after refresh')

      // Játékosszám továbbra is 2 (ez bizonyítja hogy a state megmaradt)
      await waitForPlayerCount(player1, 2)

      console.log('✅ Player count remained at 2 after refresh')

      // Ellenőrizzük, hogy a QR kód továbbra is látható (lobby state megmaradt)
      const qrCodeHeading = player1.getByRole('heading', {
        name: /who is the imposter/i,
      })
      await expect(qrCodeHeading).toBeVisible({ timeout: 10000 })

      console.log('✅ QR code still visible (lobby state maintained)')

      // Start game gomb továbbra is látható (de disabled 2 játékosnál)
      const startGameButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(startGameButton).toBeVisible({ timeout: 10000 })

      console.log('✅ Start game button still visible')

      console.log('✅ Browser refresh maintains game state in lobby')
    } finally {
      await context1.close()
      await context2.close()
    }
  })
})
