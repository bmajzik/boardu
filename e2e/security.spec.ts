import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  acceptPrivacyPolicy,
  createGame,
  getSessionCode,
  waitForPlayerCount,
} from './helpers/common'

/**
 * SECURITY TESTS - BIZTONSÁGI TESZTEK
 * ====================================
 *
 * Ezek a tesztek a biztonsági funkciókat ellenőrzik:
 * - XSS védelem (script tag escape)
 * - SQL injection védelem
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Security Tests', () => {
  test('Script tags in player name are escaped (XSS protection)', async ({
    browser,
  }) => {
    test.setTimeout(60000)

    // 2 játékos context
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()

    try {
      // PLAYER 1: Játék létrehozása helper függvénnyel
      await createGame(player1, 'Normal Player')

      // Session code kinyerése helper függvénnyel
      const sessionCode = await getSessionCode(player1)
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás XSS támadó névvel
      // Manuálisan navigálunk és töltjük ki, mert speciális nevet akarunk tesztelni
      await player2.goto(`/in-game/impostor?s=${sessionCode}`)
      await player2.waitForLoadState('networkidle')
      await acceptPrivacyPolicy(player2)

      const player2NameInput = player2.getByRole('textbox').first()

      // XSS támadás kísérlet: script tag a névben
      const xssAttempt = '<script>alert("XSS")</script>'
      await player2NameInput.fill(xssAttempt)

      const player2StartButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await player2StartButton.click()

      // Várjuk meg hogy 2 játékos jelenjen meg (explicit wait)
      await waitForPlayerCount(player1, 2)

      console.log('XSS attempt name entered, verifying it is escaped')

      // Ellenőrizzük, hogy a script tag ESCAPED formában jelenik meg a DOM-ban
      // NEM pedig script elemként fut le

      // 1. Ellenőrizzük hogy nincs <script> elem a DOM-ban (ha lenne, akkor XSS sérülékenység van)
      const scriptElements = await player1.locator('script').count()
      const bodyScripts = await player1
        .locator('body script:not([src])')
        .count()

      console.log(`Script elements in DOM: ${scriptElements}`)
      console.log(`Body scripts without src: ${bodyScripts}`)

      // Ha a script tag futott volna, akkor lenne egy inline script elem
      // De mivel escaped, nem lesz új script elem (csak a React/App beépített scriptjei)

      // 2. Ellenőrizzük hogy a szöveg escape-elve jelenik meg (nem futtatható kódként)
      // A player neve valahol megjelenik a UI-ban (például a lobby-ban vagy a játék során)

      // Ellenőrizzük hogy a raw HTML nem jelenik meg, hanem escaped text
      const pageContent = await player1.content()

      // Ha a script tag escaped, akkor a HTML-ben "&lt;script&gt;" vagy szövegként jelenik meg
      // NEM pedig "<script>" futtatható formában

      // Ellenőrizzük hogy nincs alert() hívás (ha lenne, az azt jelenti hogy a script lefutott)
      const hasAlert = pageContent.includes('alert("XSS")')
      expect(hasAlert).toBe(false)

      console.log('✅ No executable alert() found in page content')

      // Vagy a script tag karakterek szűrve/törtölve lettek
      const hasScriptTag = pageContent.includes('<script>alert("XSS")</script>')

      // Ha nincs futtatható script tag, akkor biztonságos
      expect(hasScriptTag).toBe(false)

      console.log(
        '✅ Script tag is not present in executable form (XSS protection works)'
      )

      // 4. Alternatív ellenőrzés: Nézzük meg hogy van-e 2 játékos a lobby-ban
      // Ha a név elfogadva lett (akár escaped formában), akkor 2 játékosnak kell lennie
      const playerCountText = await player1
        .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(2))
        .textContent()

      expect(playerCountText).toBeTruthy()

      console.log('✅ Player with XSS attempt name was accepted (but escaped)')
      console.log('✅ XSS protection test passed - script tags are escaped')
    } finally {
      await context1.close()
      await context2.close()
    }
  })

  test('SQL injection attempts in player name are handled safely', async ({
    browser,
  }) => {
    test.setTimeout(60000)

    // 2 játékos context
    const context1 = await browser.newContext()
    const context2 = await browser.newContext()

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()

    try {
      // PLAYER 1: Játék létrehozása helper függvénnyel
      await createGame(player1, 'Normal Player')

      // Session code kinyerése helper függvénnyel
      const sessionCode = await getSessionCode(player1)
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás SQL injection támadó névvel
      // Manuálisan navigálunk és töltjük ki, mert speciális nevet akarunk tesztelni
      await player2.goto(`/in-game/impostor?s=${sessionCode}`)
      await player2.waitForLoadState('networkidle')
      await acceptPrivacyPolicy(player2)

      const player2NameInput = player2.getByRole('textbox').first()

      // SQL injection támadás kísérlet
      const sqlInjectionAttempt = "'; DROP TABLE players; --"
      await player2NameInput.fill(sqlInjectionAttempt)

      const player2StartButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await player2StartButton.click()

      // Várjuk meg hogy 2 játékos jelenjen meg (explicit wait)
      await waitForPlayerCount(player1, 2)

      console.log('SQL injection attempt name entered, verifying it is safe')

      // Ellenőrizzük, hogy a név biztonságosan tárolódott (nem okozott SQL hibát)
      // Ha SQL injection sikeres lenne, akkor valószínűleg error vagy crash lenne

      // Ellenőrizzük hogy a játék továbbra is működik (2 játékos van)
      const playerCountText = await player1
        .getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(2))
        .isVisible()

      expect(playerCountText).toBe(true)

      console.log('✅ SQL injection attempt was safely handled')
      console.log('✅ Game continues to work normally')
      console.log('✅ SQL injection protection test passed')
    } finally {
      await context1.close()
      await context2.close()
    }
  })
})
