import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  acceptPrivacyPolicy,
  getSessionCode,
  waitForPlayerCount,
} from './helpers/common'

/**
 * SESSION LIFECYCLE TESTS - SESSION ÉLETCIKLUS TESZTELÉSE
 * =========================================================
 *
 * Ezek a tesztek a session létrehozását és kezelését ellenőrzik:
 * - Több session egyidejű létrehozása (race condition)
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Parallel Promise.all() használata race condition tesztelésre
 */

test.describe('Session Lifecycle Tests', () => {
  test('Creating multiple sessions simultaneously works', async ({
    browser,
  }) => {
    test.setTimeout(90000)

    // 3 játékos context (mindhárom egyszerre fog session-t létrehozni)
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()
    const context3 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()
    const player3 = await context3.newPage()

    try {
      console.log('Starting simultaneous session creation test')

      // Mind a 3 játékos navigál a game page-re PÁRHUZAMOSAN
      await Promise.all([
        (async () => {
          await player1.goto('/game/impostor')
          await player1.waitForLoadState('networkidle')
          await acceptPrivacyPolicy(player1)
        })(),
        (async () => {
          await player2.goto('/game/impostor')
          await player2.waitForLoadState('networkidle')
          await acceptPrivacyPolicy(player2)
        })(),
        (async () => {
          await player3.goto('/game/impostor')
          await player3.waitForLoadState('networkidle')
          await acceptPrivacyPolicy(player3)
        })(),
      ])

      console.log('All players loaded game page')

      // Mind a 3 játékos EGYSZERRE megnyomja a "Create Game" gombot
      const createButton1 = player1.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })
      const createButton2 = player2.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })
      const createButton3 = player3.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })

      await expect(createButton1).toBeVisible({ timeout: 10000 })
      await expect(createButton2).toBeVisible({ timeout: 10000 })
      await expect(createButton3).toBeVisible({ timeout: 10000 })

      console.log('All "Create Game" buttons visible, clicking simultaneously')

      // EGYSZERRE kattintunk (race condition teszt)
      await Promise.all([
        createButton1.click(),
        createButton2.click(),
        createButton3.click(),
      ])

      console.log('All players clicked "Create Game" simultaneously')

      // Várjuk meg hogy mindhárom átirányítódjon a lobby-ba
      await Promise.all([
        player1.waitForURL('**/in-game/impostor', { timeout: 15000 }),
        player2.waitForURL('**/in-game/impostor', { timeout: 15000 }),
        player3.waitForURL('**/in-game/impostor', { timeout: 15000 }),
      ])

      console.log('All players redirected to lobby')

      // Mind a 3 játékos kitölti a nevet és indul
      await Promise.all([
        (async () => {
          const nameInput = player1.getByRole('textbox').first()
          await nameInput.fill('Player 1')
          const startButton = player1.getByRole('button', {
            name: REGEX_PATTERNS.START_GAME,
          })
          await startButton.click()
        })(),
        (async () => {
          const nameInput = player2.getByRole('textbox').first()
          await nameInput.fill('Player 2')
          const startButton = player2.getByRole('button', {
            name: REGEX_PATTERNS.START_GAME,
          })
          await startButton.click()
        })(),
        (async () => {
          const nameInput = player3.getByRole('textbox').first()
          await nameInput.fill('Player 3')
          const startButton = player3.getByRole('button', {
            name: REGEX_PATTERNS.START_GAME,
          })
          await startButton.click()
        })(),
      ])

      // Várjuk meg hogy mindhárom játékos bekerüljön a lobby-ba (explicit wait)
      await Promise.all([
        waitForPlayerCount(player1, 1),
        waitForPlayerCount(player2, 1),
        waitForPlayerCount(player3, 1),
      ])

      console.log('All players entered names and started')

      // Session code-ok kinyerése mindhárom játékostól helper függvénnyel
      const sessionCode1 = await getSessionCode(player1)
      const sessionCode2 = await getSessionCode(player2)
      const sessionCode3 = await getSessionCode(player3)

      console.log(`Player 1 session code: ${sessionCode1}`)
      console.log(`Player 2 session code: ${sessionCode2}`)
      console.log(`Player 3 session code: ${sessionCode3}`)

      // KULCS ELLENŐRZÉS: Mind a 3 session code KÜLÖNBÖZŐ kell legyen
      // Ha van session collision, akkor valamelyik kettő ugyanaz lenne
      expect(sessionCode1).not.toBe(sessionCode2)
      expect(sessionCode1).not.toBe(sessionCode3)
      expect(sessionCode2).not.toBe(sessionCode3)

      console.log('✅ All session codes are unique (no collision)')

      // Ellenőrizzük, hogy mindhárom játékos a saját lobby-jában van (1 játékos)
      const player1Count = await player1
        .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
        .isVisible()
      const player2Count = await player2
        .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
        .isVisible()
      const player3Count = await player3
        .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
        .isVisible()

      expect(player1Count).toBe(true)
      expect(player2Count).toBe(true)
      expect(player3Count).toBe(true)

      console.log('✅ All players are in separate lobbies (1 player each)')

      // Ellenőrizzük, hogy a session-ök valóban különbözőek
      // Próbáljuk meg hogy Player 2 csatlakozzon Player 1 session-éhez
      const context4 = await browser.newContext()
      const joiningPlayer = await context4.newPage()

      try {
        await joiningPlayer.goto(`/in-game/impostor?s=${sessionCode1}`)
        await joiningPlayer.waitForLoadState('networkidle')
        await acceptPrivacyPolicy(joiningPlayer)

        const joiningNameInput = joiningPlayer.getByRole('textbox').first()
        await joiningNameInput.fill('Joining Player')

        const joiningStartButton = joiningPlayer.getByRole('button', {
          name: REGEX_PATTERNS.START_GAME,
        })
        await joiningStartButton.click()

        // Várjuk meg hogy Player 1 lobby-jában 2 játékos legyen (explicit wait)
        await waitForPlayerCount(player1, 2)

        console.log('✅ Another player can join Player 1 session')

        // Ellenőrizzük hogy Player 2 és Player 3 lobby-jában továbbra is 1 játékos van
        const player2StillOne = await player2
          .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
          .isVisible()
        const player3StillOne = await player3
          .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
          .isVisible()

        expect(player2StillOne).toBe(true)
        expect(player3StillOne).toBe(true)

        console.log('✅ Player 2 and Player 3 still have separate sessions')
        console.log(
          '✅ Creating multiple sessions simultaneously works correctly'
        )
      } finally {
        await context4.close()
      }
    } finally {
      await context1.close()
      await context2.close()
      await context3.close()
    }
  })
})
