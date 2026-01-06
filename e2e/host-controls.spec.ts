import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  createGame,
  getSessionCode,
  joinSession,
  waitForPlayerCount,
} from './helpers/common'

/**
 * HOST CONTROLS TESTS - HOST-SPECIFIKUS FUNKCIÓK TESZTELÉSE
 * ===========================================================
 *
 * Ezek a tesztek a host szerepkör jogosultságait ellenőrzik:
 * - Csak a host indíthatja el a játékot
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Host Controls Tests', () => {
  test('Non-host players cannot start the game', async ({ browser }) => {
    test.setTimeout(60000)

    // 3 játékos context
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()
    const context3 = await browser.newContext()

    const host = await context1.newPage()
    const player2 = await context2.newPage()
    const player3 = await context3.newPage()

    try {
      // HOST: Játék létrehozása helper függvénnyel
      await createGame(host, 'Host Player')

      // Session code kinyerése helper függvénnyel
      const sessionCode = await getSessionCode(host)
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2 & 3: Csatlakozás helper függvénnyel
      await joinSession(player2, sessionCode, 'Player 2')
      await joinSession(player3, sessionCode, 'Player 3')

      // Várjuk meg hogy 3 játékos legyen (explicit wait)
      await waitForPlayerCount(host, 3)

      console.log('3 players in lobby')

      // HOST: Start game gomb ENABLED (3 játékosnál)
      const hostStartGameButton = host.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(hostStartGameButton).toBeVisible({ timeout: 10000 })
      await expect(hostStartGameButton).toBeEnabled({ timeout: 10000 })

      console.log('✅ Host: Start game button is ENABLED')

      // PLAYER 2: Start game gomb DISABLED vagy NOT VISIBLE
      const player2StartGameButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })

      const isPlayer2StartButtonVisible = await player2StartGameButton
        .isVisible()
        .catch(() => false)

      if (isPlayer2StartButtonVisible) {
        // Ha látható, akkor disabled kell legyen
        const isPlayer2StartButtonEnabled = await player2StartGameButton
          .isEnabled()
          .catch(() => false)
        expect(isPlayer2StartButtonEnabled).toBe(false)
        console.log('✅ Player 2: Start game button is DISABLED')
      } else {
        // Ha nem látható, az is rendben van
        console.log('✅ Player 2: Start game button is NOT VISIBLE')
      }

      // PLAYER 3: Start game gomb DISABLED vagy NOT VISIBLE
      const player3StartGameButton = player3.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })

      const isPlayer3StartButtonVisible = await player3StartGameButton
        .isVisible()
        .catch(() => false)

      if (isPlayer3StartButtonVisible) {
        // Ha látható, akkor disabled kell legyen
        const isPlayer3StartButtonEnabled = await player3StartGameButton
          .isEnabled()
          .catch(() => false)
        expect(isPlayer3StartButtonEnabled).toBe(false)
        console.log('✅ Player 3: Start game button is DISABLED')
      } else {
        // Ha nem látható, az is rendben van
        console.log('✅ Player 3: Start game button is NOT VISIBLE')
      }

      // Csak a HOST indíthatja el a játékot
      await hostStartGameButton.click()

      // Várjuk meg hogy a játék elinduljon (Received word screen - explicit wait)
      const hostEndRoundButton = host.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(hostEndRoundButton).toBeVisible({ timeout: 15000 })

      console.log('✅ Host successfully started the game')

      // Ellenőrizzük, hogy a többi játékos is látja a játékot
      const player2EndRoundButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player2EndRoundButton).toBeVisible({ timeout: 15000 })

      const player3EndRoundButton = player3.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player3EndRoundButton).toBeVisible({ timeout: 15000 })

      console.log('✅ All players see the game started')
      console.log('✅ Non-host players cannot start the game - only host can')
    } finally {
      await context1.close()
      await context2.close()
      await context3.close()
    }
  })
})
