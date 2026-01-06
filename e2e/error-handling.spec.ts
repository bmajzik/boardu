import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  acceptPrivacyPolicy,
  createGame,
  getSessionCode,
  setupE2EMode,
} from './helpers/common'

/**
 * ERROR HANDLING TESTS - HIBAKEZELÉS TESZTELÉSE
 * ===============================================
 *
 * Ezek a tesztek a hibakezelést és validációkat tesztelik:
 * - Hiányzó/üres név
 * - Whitespace-only név
 * - Már használt név (duplikált)
 * - Hibás/nem létező game code a Join dialog-ban
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Error Handling Tests', () => {
  test.beforeEach(async ({ page }) => {
    await setupE2EMode(page)
  })

  test('Empty name keeps Start button disabled', async ({ page }) => {
    // Létrehozunk egy új játékot
    await page.goto('/game/impostor')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    const createButton = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

    // NEM töltjük ki a név mezőt (hagyjuk üresen)
    const nameInput = page.getByRole('textbox').first()
    await expect(nameInput).toBeVisible()

    // Ellenőrizzük, hogy a Start game gomb disabled
    const startButton = page.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(startButton).toBeDisabled({ timeout: 5000 })

    console.log('Start button correctly disabled with empty name')
  })

  test('Whitespace-only name keeps Start button disabled', async ({ page }) => {
    // Létrehozunk egy új játékot
    await page.goto('/game/impostor')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    const createButton = page.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await page.waitForURL('**/in-game/impostor', { timeout: 10000 })

    // Kitöltjük a név mezőt csak space-ekkel
    const nameInput = page.getByRole('textbox').first()
    await nameInput.fill('   ')

    // Ellenőrizzük, hogy a Start game gomb disabled
    const startButton = page.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(startButton).toBeDisabled({ timeout: 5000 })

    console.log('Start button correctly disabled with whitespace-only name')
  })

  test('Duplicate name shows error', async ({ browser }) => {
    // Két különböző browser context létrehozása (2 játékos szimulálása)
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()

    try {
      // PLAYER 1: Játék létrehozása
      await createGame(player1, 'John Doe')

      // Session code kinyerése
      const sessionCode = await getSessionCode(player1)

      expect(sessionCode).toBeTruthy()
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás UGYANAZZAL A NÉVVEL
      await player2.goto(`/in-game/impostor?s=${sessionCode}`)
      await player2.waitForLoadState('networkidle')
      await acceptPrivacyPolicy(player2)

      const player2NameInput = player2.getByRole('textbox').first()
      await player2NameInput.fill('John Doe') // UGYANAZ A NÉV!

      const player2StartButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await player2StartButton.click()

      // Ellenőrizzük, hogy a "Name already exists" hibaüzenet megjelenik
      const nameTakenError = player2.getByText(REGEX_PATTERNS.NAME_TAKEN)
      await expect(nameTakenError).toBeVisible({ timeout: 10000 })

      console.log('Duplicate name error shown correctly')
    } finally {
      // Cleanup
      await context1.close()
      await context2.close()
    }
  })

  test('Invalid game code in Join dialog shows error', async ({ page }) => {
    // Navigálás a főoldalra
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(page)

    // Keressük meg és kattintsunk a "Join game" gombra
    const joinGameButton = page.getByRole('button', {
      name: REGEX_PATTERNS.JOIN_GAME,
    })
    await expect(joinGameButton).toBeVisible({ timeout: 10000 })
    await joinGameButton.click()

    // Keressük meg a game code input mezőt
    const gameCodeInput = page.getByRole('textbox', {
      name: REGEX_PATTERNS.GAME_CODE,
    })
    await expect(gameCodeInput).toBeVisible({ timeout: 10000 })

    // Írjunk be egy HIBÁS game code-ot
    const invalidGameCode = 'INVALID123'
    await gameCodeInput.fill(invalidGameCode)

    // Keressük meg és kattintsunk a "Join" gombra
    const joinButton = page.getByRole('button', {
      name: /join/i,
    })
    await expect(joinButton).toBeVisible({ timeout: 5000 })
    await joinButton.click()

    // Ellenőrizzük, hogy valamelyik hibaüzenet megjelenik:
    // - "Invalid game code" vagy
    // - "Such a code is not found among the games"
    const invalidCodeError = page.getByText(REGEX_PATTERNS.INVALID_GAME_CODE)
    const gameNotFoundError = page.getByText(REGEX_PATTERNS.GAME_NOT_FOUND)

    const invalidCodeVisible = await invalidCodeError
      .isVisible()
      .catch(() => false)
    const gameNotFoundVisible = await gameNotFoundError
      .isVisible()
      .catch(() => false)

    // Legalább az egyik hibaüzenetnek meg kell jelennie
    expect(invalidCodeVisible || gameNotFoundVisible).toBe(true)

    if (invalidCodeVisible) {
      console.log('Invalid game code error shown correctly')
    } else if (gameNotFoundVisible) {
      console.log('Game not found error shown correctly')
    }
  })
})
