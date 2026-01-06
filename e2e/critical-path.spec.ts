import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  createGame,
  getSessionCode,
  joinSession,
  waitForPlayerCount,
} from './helpers/common'

/**
 * CRITICAL PATH TESTS - LEGFONTOSABB ÜZLETI LOGIKA
 * ==================================================
 *
 * Ezek a tesztek az alkalmazás kritikus üzleti funkcióit tesztelik:
 * - Session létrehozás és csatlakozás
 * - Teljes játékkör (szavazás, eredmény)
 * - Multi-player interakciók
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Critical Path Tests', () => {
  test('Session creation and join flow', async ({ browser }) => {
    // Két különböző browser context létrehozása (2 játékos szimulálása)
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()

    // PLAYER 1: Játék létrehozása
    await createGame(player1, 'Player 1')

    // Session code kinyerése
    const sessionCode = await getSessionCode(player1)

    expect(sessionCode).toBeTruthy()
    expect(sessionCode.length).toBeGreaterThan(0)

    console.log(`Session code: ${sessionCode}`)

    // ELLENŐRZÉS: 1 JÁTÉKOS - Start game gomb disabled
    const player1StartButtonDisabled = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(player1StartButtonDisabled).toBeDisabled()

    // Ellenőrizzük a szövegeket (1 játékos)
    await expect(
      player1.getByRole('heading', { name: REGEX_PATTERNS.GAME_TITLE })
    ).toBeVisible()
    await expect(player1.getByText(REGEX_PATTERNS.GAME_ID)).toBeVisible()
    await expect(
      player1.getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
    ).toBeVisible()
    await expect(player1.getByText(REGEX_PATTERNS.MIN_PLAYERS)).toBeVisible()

    // PLAYER 2: Csatlakozás direkt URL-lel
    await joinSession(player2, sessionCode, 'Player 2')

    // ELLENŐRZÉS: 2 JÁTÉKOS - Start game gomb MÉG MINDIG disabled
    // (minimum 3 játékos kell)
    // Csak Player1 (host) látja a gombot!
    const player1StartButtonStillDisabled = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(player1StartButtonStillDisabled).toBeDisabled({
      timeout: 10000,
    })

    // Player2 NEM host, így nem látja a gombot - helyette egy "Wait" üzenetet lát
    await expect(
      player2.getByText(REGEX_PATTERNS.WAIT_FOR_ORGANIZER)
    ).toBeVisible()

    // ELLENŐRZÉS: Mindkét játékos látja, hogy 2 játékos van a lobby-ban
    await waitForPlayerCount(player1, 2)
    await waitForPlayerCount(player2, 2)

    // Ellenőrizzük a szövegeket Player 1 oldalán (2 játékos)
    await expect(
      player1.getByRole('heading', { name: REGEX_PATTERNS.GAME_TITLE })
    ).toBeVisible()
    await expect(player1.getByText(REGEX_PATTERNS.GAME_ID)).toBeVisible()
    await expect(player1.getByText(REGEX_PATTERNS.MIN_PLAYERS)).toBeVisible()

    // Ellenőrizzük a szövegeket Player 2 oldalán (2 játékos)
    // Player2 nem host, így nem látja a minimum játékos számot - csak a "Wait" üzenetet
    await expect(
      player2.getByRole('heading', { name: REGEX_PATTERNS.GAME_TITLE })
    ).toBeVisible()
    await expect(player2.getByText(REGEX_PATTERNS.GAME_ID)).toBeVisible()
    // Player2-nek ezt kell látnia a minimum játékos üzenet helyett:
    await expect(
      player2.getByText(REGEX_PATTERNS.WAIT_FOR_ORGANIZER)
    ).toBeVisible()

    // Cleanup
    await context1.close()
    await context2.close()
  })

  test('Start game button enabled with 3 players', async ({ browser }) => {
    // Három különböző browser context létrehozása (3 játékos szimulálása)
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()
    const context3 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()
    const player3 = await context3.newPage()

    // PLAYER 1: Játék létrehozása
    await createGame(player1, 'Player 1')

    // Session code kinyerése
    const sessionCode = await getSessionCode(player1)

    expect(sessionCode).toBeTruthy()
    console.log(`Session code: ${sessionCode}`)

    // PLAYER 2: Csatlakozás
    await joinSession(player2, sessionCode, 'Player 2')

    // PLAYER 3: Csatlakozás
    await joinSession(player3, sessionCode, 'Player 3')

    // ELLENŐRZÉS: 3 JÁTÉKOS - Start game gomb ENABLED!
    const player1StartButtonEnabled = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(player1StartButtonEnabled).toBeEnabled({ timeout: 10000 })

    // Ellenőrizzük, hogy mind a 3 játékos látja: "Number of players: 3"
    await waitForPlayerCount(player1, 3)
    await waitForPlayerCount(player2, 3)
    await waitForPlayerCount(player3, 3)

    // Ellenőrizzük a szövegeket Player 1 oldalán (host)
    await expect(
      player1.getByRole('heading', { name: REGEX_PATTERNS.GAME_TITLE })
    ).toBeVisible()
    await expect(player1.getByText(REGEX_PATTERNS.GAME_ID)).toBeVisible()

    // Player 2 és Player 3 látják a "Wait for organizer" üzenetet
    await expect(
      player2.getByText(REGEX_PATTERNS.WAIT_FOR_ORGANIZER)
    ).toBeVisible()
    await expect(
      player3.getByText(REGEX_PATTERNS.WAIT_FOR_ORGANIZER)
    ).toBeVisible()

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })
})
