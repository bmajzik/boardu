import { test, expect } from '@playwright/test'

import { REGEX_PATTERNS } from './fixtures/texts'
import {
  getSessionCode,
  waitForPlayerCount,
  setupE2EMode,
  setupWebBrowserMode,
} from './helpers/common'

/**
 * WEB BROWSER - DOWNLOAD APP MESSAGE TESTS
 * ==========================================
 *
 * Ezek a tesztek ellenőrzik, hogy a web böngészős játékosok
 * látják-e a DownloadAppMessage overlay-t a HomePage-en.
 *
 * KÜLÖNBSÉG AZ ALAP E2E TESZTEKTŐL:
 * - setupWebBrowserMode() használata setupE2EMode() helyett
 * - DownloadAppMessage megjelenítésének tesztelése
 *
 * FLOW:
 * 1. 3 játékos web böngészőben játszik
 * 2. Játék létrehozása és csatlakozás
 * 3. Játék folyamata (opcionális - most egyszerűsített)
 * 4. Visszanavigálás a HomePage-re
 * 5. DownloadAppMessage overlay megjelenik
 */

test.describe('Web Browser - Download App Message', () => {
  test('4 web browser players see DownloadAppMessage after game session', async ({
    browser,
  }) => {
    test.setTimeout(90000) // Increase timeout to 90 seconds for full game flow
    // 4 játékos létrehozása web browser módban
    const context1 = await browser.newContext({
      baseURL: 'http://localhost:8910',
    })
    const context2 = await browser.newContext({
      baseURL: 'http://localhost:8910',
    })
    const context3 = await browser.newContext({
      baseURL: 'http://localhost:8910',
    })
    const context4 = await browser.newContext({
      baseURL: 'http://localhost:8910',
    })

    const player1 = await context1.newPage()
    const player2 = await context2.newPage()
    const player3 = await context3.newPage()
    const player4 = await context4.newPage()

    try {
      // E2E mód beállítása mindnégy játékosnak (játék közben normál E2E mód)
      await setupE2EMode(player1, { acceptPrivacyPolicy: true })
      await setupE2EMode(player2, { acceptPrivacyPolicy: true })
      await setupE2EMode(player3, { acceptPrivacyPolicy: true })
      await setupE2EMode(player4, { acceptPrivacyPolicy: true })

      // PLAYER 1: Játék létrehozása
      await player1.goto('/game/impostor')
      await player1.waitForLoadState('networkidle')

      const createButton1 = player1.getByRole('button', {
        name: REGEX_PATTERNS.CREATE_GAME,
      })
      await createButton1.click()

      await player1.waitForURL('**/in-game/impostor', { timeout: 10000 })

      const nameInput1 = player1.getByRole('textbox').first()
      await nameInput1.fill('Player 1 (Web)')

      const startButton1 = player1.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await startButton1.click()

      // Session code kinyerése
      const sessionCode = await getSessionCode(player1)
      console.log(`Session code: ${sessionCode}`)

      // PLAYER 2: Csatlakozás
      await player2.goto(`/in-game/impostor?s=${sessionCode}`)
      await player2.waitForLoadState('networkidle')

      const nameInput2 = player2.getByRole('textbox').first()
      await nameInput2.fill('Player 2 (Web)')

      const startButton2 = player2.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await startButton2.click()

      // PLAYER 3: Csatlakozás
      await player3.goto(`/in-game/impostor?s=${sessionCode}`)
      await player3.waitForLoadState('networkidle')

      const nameInput3 = player3.getByRole('textbox').first()
      await nameInput3.fill('Player 3 (Web)')

      const startButton3 = player3.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await startButton3.click()

      // PLAYER 4: Csatlakozás
      await player4.goto(`/in-game/impostor?s=${sessionCode}`)
      await player4.waitForLoadState('networkidle')

      const nameInput4 = player4.getByRole('textbox').first()
      await nameInput4.fill('Player 4 (Web)')

      const startButton4 = player4.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await startButton4.click()

      // ELLENŐRZÉS: Mindnégy játékos látja, hogy 4 játékos van a lobby-ban
      await waitForPlayerCount(player1, 4)
      await waitForPlayerCount(player2, 4)
      await waitForPlayerCount(player3, 4)
      await waitForPlayerCount(player4, 4)

      console.log('✅ 4 web browser player joined the game')

      // Játék indítása (csak a host tud indítani)
      const hostStartButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.START_GAME,
      })
      await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
      await hostStartButton.click()

      console.log('✅ Game started by host')

      // Várjuk meg, hogy megjelenjen az "End of round" gomb mindhárom játékosnál
      // és kattintsunk rá (a játékosok látják a saját szavukat)
      const player1EndRoundButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player1EndRoundButton).toBeVisible({ timeout: 15000 })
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

      const player4EndRoundButton = player4.getByRole('button', {
        name: REGEX_PATTERNS.ROUND_END,
      })
      await expect(player4EndRoundButton).toBeVisible({ timeout: 15000 })
      await player4EndRoundButton.click()

      console.log('✅ All players clicked End of round')

      // Várjuk meg, hogy megjelenjen a szavazási képernyő
      await expect(
        player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
      ).toBeVisible({ timeout: 15000 })

      console.log('✅ Voting screen appeared')

      // SZAVAZÁS: Mindnégy játékos szavaz
      // Player 1 szavaz Player 2-re
      const player1VoteOption = player1.getByText('Player 2 (Web)').first()
      await player1VoteOption.click()
      const player1VoteButton = player1.getByRole('button', {
        name: REGEX_PATTERNS.VOTE,
      })
      await expect(player1VoteButton).toBeEnabled({ timeout: 5000 })
      await player1VoteButton.click()

      console.log('✅ Player 1 voted')

      // Player 2 szavaz Player 3-ra
      const player2VoteOption = player2.getByText('Player 3 (Web)').first()
      await player2VoteOption.click()
      const player2VoteButton = player2.getByRole('button', {
        name: REGEX_PATTERNS.VOTE,
      })
      await expect(player2VoteButton).toBeEnabled({ timeout: 5000 })
      await player2VoteButton.click()

      console.log('✅ Player 2 voted')

      // Player 3 szavaz Player 2-re
      const player3VoteOption = player3.getByText('Player 2 (Web)').first()
      await player3VoteOption.click()
      const player3VoteButton = player3.getByRole('button', {
        name: REGEX_PATTERNS.VOTE,
      })
      await expect(player3VoteButton).toBeEnabled({ timeout: 5000 })
      await player3VoteButton.click()

      console.log('✅ Player 3 voted')

      // Player 4 szavaz Player 2-re
      const player4VoteOption = player4.getByText('Player 2 (Web)').first()
      await player4VoteOption.click()
      const player4VoteButton = player4.getByRole('button', {
        name: REGEX_PATTERNS.VOTE,
      })
      await expect(player4VoteButton).toBeEnabled({ timeout: 5000 })
      await player4VoteButton.click()

      console.log('✅ Player 4 voted')

      // Várjuk meg az eredmény dialogot
      await expect(
        player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)
      ).toBeVisible({
        timeout: 15000,
      })
      await expect(
        player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)
      ).toBeVisible({
        timeout: 15000,
      })
      await expect(
        player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)
      ).toBeVisible({
        timeout: 15000,
      })
      await expect(
        player4.getByText(REGEX_PATTERNS.VOTING_RESULTS)
      ).toBeVisible({
        timeout: 15000,
      })

      console.log('✅ Voting result dialog appeared')

      // Várunk a countdown-ra és az eredményre (3 sec countdown + 1 sec delay + 2 sec buffer)
      await player1.waitForTimeout(6000)

      console.log('✅ Game flow completed')

      // Most bezárjuk a régi page-eket és újakat hozunk létre web browser módban
      await player1.close()
      await player2.close()
      await player3.close()
      await player4.close()

      // Új context-ek web browser módban (nincs E2E flag, privacyPolicy elfogadva)
      const webContext1 = await browser.newContext({
        baseURL: 'http://localhost:8910',
      })
      const webContext2 = await browser.newContext({
        baseURL: 'http://localhost:8910',
      })
      const webContext3 = await browser.newContext({
        baseURL: 'http://localhost:8910',
      })
      const webContext4 = await browser.newContext({
        baseURL: 'http://localhost:8910',
      })

      const webPlayer1 = await webContext1.newPage()
      const webPlayer2 = await webContext2.newPage()
      const webPlayer3 = await webContext3.newPage()
      const webPlayer4 = await webContext4.newPage()

      // Web browser mód beállítása (nincs E2E flag)
      await setupWebBrowserMode(webPlayer1, { acceptPrivacyPolicy: true })
      await setupWebBrowserMode(webPlayer2, { acceptPrivacyPolicy: true })
      await setupWebBrowserMode(webPlayer3, { acceptPrivacyPolicy: true })
      await setupWebBrowserMode(webPlayer4, { acceptPrivacyPolicy: true })

      // PLAYER 1: Navigálás HomePage-re web browser módban
      await webPlayer1.goto('/')
      await webPlayer1.waitForLoadState('networkidle')

      // ELLENŐRZÉS: Player 1 látja a DownloadAppMessage-t
      const downloadMessage1 = webPlayer1
        .getByTestId('download-app-message')
        .first()
      await expect(downloadMessage1).toBeVisible({ timeout: 10000 })

      console.log('✅ Player 1 sees DownloadAppMessage on HomePage')

      // PLAYER 2: Navigálás HomePage-re web browser módban
      await webPlayer2.goto('/')
      await webPlayer2.waitForLoadState('networkidle')

      const downloadMessage2 = webPlayer2
        .getByTestId('download-app-message')
        .first()
      await expect(downloadMessage2).toBeVisible({ timeout: 10000 })

      console.log('✅ Player 2 sees DownloadAppMessage on HomePage')

      // PLAYER 3: Navigálás HomePage-re web browser módban
      await webPlayer3.goto('/')
      await webPlayer3.waitForLoadState('networkidle')

      const downloadMessage3 = webPlayer3
        .getByTestId('download-app-message')
        .first()
      await expect(downloadMessage3).toBeVisible({ timeout: 10000 })

      console.log('✅ Player 3 sees DownloadAppMessage on HomePage')

      // PLAYER 4: Navigálás HomePage-re web browser módban
      await webPlayer4.goto('/')
      await webPlayer4.waitForLoadState('networkidle')

      const downloadMessage4 = webPlayer4
        .getByTestId('download-app-message')
        .first()
      await expect(downloadMessage4).toBeVisible({ timeout: 10000 })

      console.log('✅ Player 4 sees DownloadAppMessage on HomePage')

      console.log('✅ All web browser players see DownloadAppMessage')

      // Cleanup web contexts
      await webContext1.close()
      await webContext2.close()
      await webContext3.close()
      await webContext4.close()
    } finally {
      // Cleanup original contexts
      await context1.close()
      await context2.close()
      await context3.close()
      await context4.close()
    }
  })
})
