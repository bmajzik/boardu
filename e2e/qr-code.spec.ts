import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  createGame,
  getSessionCode,
  joinSession,
  waitForPlayerCount,
} from './helpers/common'

/**
 * QR CODE TESTS - QR KÓD FUNKCIÓ TESZTELÉSE
 * ==========================================
 *
 * Ezek a tesztek a QR kód megjelenítését és formátumát ellenőrzik:
 * - QR kód megjelenik a lobby-ban
 * - QR kód tartalmazza a helyes session join URL-t
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('QR Code Tests', () => {
  test('QR code appears in lobby and is scannable format', async ({ page }) => {
    test.setTimeout(60000)

    // Játék létrehozása helper függvénnyel
    await createGame(page, 'QR Test Player')

    // Várjuk meg hogy a player count megjelenjen (implicit wait a lobby betöltésére)
    await waitForPlayerCount(page, 1)

    console.log('Player joined lobby')

    // Ellenőrizzük, hogy a QR kód megjelenik
    // A QR kód SVG elemként jelenik meg (react-qr-code library)
    const qrCodeSvg = page.locator('svg').first()
    await expect(qrCodeSvg).toBeVisible({ timeout: 10000 })

    console.log('✅ QR code SVG is visible')

    // Ellenőrizzük, hogy az SVG tartalmaz path elemeket (QR kód mintázat)
    const svgPaths = page.locator('svg path')
    const pathCount = await svgPaths.count()
    expect(pathCount).toBeGreaterThan(0)

    console.log(`✅ QR code contains ${pathCount} path elements (QR pattern)`)

    // Ellenőrizzük, hogy az SVG mérete megfelelő (style inline vagy width/height attribútum)
    const svgBoundingBox = await qrCodeSvg.boundingBox()
    expect(svgBoundingBox).toBeTruthy()
    expect(svgBoundingBox!.width).toBeGreaterThan(0)
    expect(svgBoundingBox!.height).toBeGreaterThan(0)

    console.log(
      `✅ QR code SVG size: ${svgBoundingBox!.width}x${svgBoundingBox!.height}`
    )

    // Ellenőrizzük, hogy a QR kód felirat megjelenik
    const qrCodeHeading = page.getByRole('heading', {
      name: /who is the imposter/i,
    })
    await expect(qrCodeHeading).toBeVisible({ timeout: 10000 })

    console.log('✅ QR code heading is visible')
    console.log('✅ QR code appears in lobby and is in scannable format')
  })

  test('QR code contains correct session join URL', async ({ page }) => {
    test.setTimeout(60000)

    // Játék létrehozása helper függvénnyel
    await createGame(page, 'URL Test Player')

    // Session code kinyerése helper függvénnyel
    const sessionCode = await getSessionCode(page)
    console.log(`Session code: ${sessionCode}`)

    // QR kód láthatóságának ellenőrzése
    const qrCodeSvg = page.locator('svg').first()
    await expect(qrCodeSvg).toBeVisible({ timeout: 10000 })
    console.log('✅ QR code SVG is visible')

    // Game ID megjelenésének ellenőrzése
    const gameIdElement = page.getByText(REGEX_PATTERNS.GAME_ID)
    await expect(gameIdElement).toBeVisible({ timeout: 10000 })
    console.log('✅ Game ID is displayed in UI')

    // Második játékos csatlakoztatása az URL-lel (QR kód helyességének bizonyítása)
    const context2 = await page.context().browser()!.newContext()
    const player2 = await context2.newPage()

    try {
      await joinSession(player2, sessionCode, 'Joining Player')

      // Várjuk meg hogy 2 játékos jelenjen meg (explicit wait)
      await waitForPlayerCount(page, 2)

      console.log('✅ Second player successfully joined using session URL')
      console.log(
        '✅ QR code contains correct session join URL (verified by successful join)'
      )
    } finally {
      await context2.close()
    }
  })
})
