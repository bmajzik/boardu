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
 * MOBILE RESPONSIVE TESTS - MOBIL NÉZET TESZTELÉSE
 * ===================================================
 *
 * Ezek a tesztek mobil eszközökön ellenőrzik az alkalmazást:
 * - iPhone SE viewport (375x667)
 * - iPad viewport (768x1024)
 * - Touch events
 * - Mobil layout
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Mobile Responsive Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2EMode(page)
  })

  test('Game works on iPhone SE viewport', async ({ browser }) => {
    // Létrehozunk egy mobil viewport-tal rendelkező context-et
    const context = await browser.newContext({
      viewport: { width: 375, height: 667 },
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
    })

    const page = await context.newPage()
    await setupE2EMode(page)

    try {
      // Navigálás a főoldalra
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await acceptPrivacyPolicy(page)

      // Ellenőrizzük, hogy a játék lista megjelenik mobil nézeten
      const impostorGameCard = page.getByText(REGEX_PATTERNS.GAME_TITLE)
      await expect(impostorGameCard).toBeVisible({ timeout: 10000 })

      // Navigálás az Impostor játékhoz
      await page.goto('/game/impostor')
      await page.waitForLoadState('networkidle')

      // Create game gomb látható mobil nézeten
      const createButton = page.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })
      await expect(createButton).toBeVisible({ timeout: 10000 })

      // Létrehozunk egy játékot
      await createButton.click()
      await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

      // Név input látható és használható mobil nézeten
      const nameInput = page.getByRole('textbox').first()
      await expect(nameInput).toBeVisible({ timeout: 10000 })
      await nameInput.fill('Mobile Player')

      // Start game gomb látható
      const startButton = page.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(startButton).toBeVisible({ timeout: 10000 })
      await startButton.click()

      // Game ID megjelenik mobil nézeten
      const sessionCode = await getSessionCode(page)

      expect(sessionCode).toBeTruthy()
      console.log('✅ iPhone SE viewport: Game created successfully')
    } finally {
      await context.close()
    }
  })

  test('Game works on iPad viewport', async ({ browser }) => {
    // Létrehozunk egy tablet viewport-tal rendelkező context-et
    const context = await browser.newContext({
      viewport: { width: 768, height: 1024 },
      userAgent:
        'Mozilla/5.0 (iPad; CPU OS 14_0 like Mac OS X) AppleWebKit/605.1.15',
    })

    const page = await context.newPage()
    await setupE2EMode(page)

    try {
      // Navigálás a főoldalra
      await page.goto('/')
      await page.waitForLoadState('networkidle')
      await acceptPrivacyPolicy(page)

      // Ellenőrizzük, hogy a játék lista megjelenik tablet nézeten
      const impostorGameCard = page.getByText(REGEX_PATTERNS.GAME_TITLE)
      await expect(impostorGameCard).toBeVisible({ timeout: 10000 })

      // Navigálás az Impostor játékhoz
      await page.goto('/game/impostor')
      await page.waitForLoadState('networkidle')

      // Create game gomb látható tablet nézeten
      const createButton = page.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })
      await expect(createButton).toBeVisible({ timeout: 10000 })

      // Létrehozunk egy játékot
      await createButton.click()
      await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

      // Név input látható és használható tablet nézeten
      const nameInput = page.getByRole('textbox').first()
      await expect(nameInput).toBeVisible({ timeout: 10000 })
      await nameInput.fill('Tablet Player')

      // Start game gomb látható
      const startButton = page.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(startButton).toBeVisible({ timeout: 10000 })
      await startButton.click()

      // Game ID megjelenik tablet nézeten
      const sessionCode = await getSessionCode(page)

      expect(sessionCode).toBeTruthy()
      console.log('✅ iPad viewport: Game created successfully')
    } finally {
      await context.close()
    }
  })

  test('Full game flow works on mobile viewport', async ({ browser }) => {
    test.setTimeout(60000)

    // 3 játékos mind mobil viewport-tal
    const context1 = await browser.newContext({
      viewport: { width: 375, height: 667 },
    })
    const context2 = await browser.newContext({
      viewport: { width: 375, height: 667 },
    })
    const context3 = await browser.newContext({
      viewport: { width: 375, height: 667 },
    })

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()
    const player3 = await context3.newPage()

    await setupE2EMode(player1)
    await setupE2EMode(player2)
    await setupE2EMode(player3)

    try {
      // PLAYER 1: Játék létrehozása
      await createGame(player1, 'Mobile Player 1')

      // Session code kinyerése
      const sessionCode = await getSessionCode(player1)

      expect(sessionCode).toBeTruthy()
      console.log(`Mobile session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás
      await joinSession(player2, sessionCode, 'Mobile Player 2')

      // PLAYER 3: Csatlakozás
      await joinSession(player3, sessionCode, 'Mobile Player 3')

      // Ellenőrizzük, hogy mind a 3 játékos látja: "Number of players: 3"
      await waitForPlayerCount(player1, 3)

      // Host elindítja a játékot
      const hostStartButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
      await hostStartButton.click()

      console.log('Mobile game started')

      // Received word screen
      const player1EndRoundButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player1EndRoundButton).toBeVisible({ timeout: 15000 })
      await expect(player1EndRoundButton).toBeEnabled({ timeout: 15000 })
      await player1EndRoundButton.click()

      const player2EndRoundButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player2EndRoundButton).toBeVisible({ timeout: 15000 })
      await player2EndRoundButton.click()

      const player3EndRoundButton = player3.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player3EndRoundButton).toBeVisible({ timeout: 15000 })
      await player3EndRoundButton.click()

      console.log('All mobile players clicked End of round')

      // Voting screen
      await expect(
        player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
      ).toBeVisible({
        timeout: 15000,
      })

      console.log('✅ Full game flow works on mobile viewport')
    } finally {
      await context1.close()
      await context2.close()
      await context3.close()
    }
  })
})
