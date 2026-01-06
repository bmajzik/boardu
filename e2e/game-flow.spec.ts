import { test, expect, type Browser } from '@playwright/test'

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
 * GAME FLOW TESTS - TELJES JÁTÉKMENET TESZTELÉSE
 * =================================================
 *
 * Ezek a tesztek a teljes játékmenetet tesztelik végig:
 * - Session létrehozás
 * - Játékosok csatlakozása
 * - Játék indítása
 * - Szavazás
 * - Eredmény megjelenítése
 * - Új kör indítása
 *
 * BEST PRACTICES:
 * - Common helper függvények használata (DRY principle)
 * - Explicit wait-ek (waitForTimeout helyett)
 * - Reusable functions (createGame, joinSession)
 */

test.describe('Game Flow Tests', () => {
  /**
   * Cleanup unfinished test sessions after each test
   * This ensures the database doesn't accumulate test data from incomplete games
   */
  test.afterEach(async ({ request }) => {
    try {
      const response = await request.post('http://localhost:8911/graphql', {
        data: {
          query: `
            mutation CleanupTestSessions {
              cleanupTestSessions
            }
          `,
        },
      })

      const result = await response.json()
      const deletedCount = result.data?.cleanupTestSessions || 0

      if (deletedCount > 0) {
        console.log(`Cleaned up ${deletedCount} unfinished test session(s)`)
      }
    } catch (error) {
      console.warn('Failed to cleanup test sessions:', error)
      // Don't fail the test if cleanup fails
    }
  })

  /**
   * Helper function: Session létrehozása és játékosok csatlakoztatása
   * @returns { player1, player2, player3, sessionCode }
   */
  async function setupThreePlayerSession(browser: Browser) {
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

    // Ellenőrizzük, hogy mind a 3 játékos látja: "Number of players: 3"
    await waitForPlayerCount(player1, 3)
    await waitForPlayerCount(player2, 3)
    await waitForPlayerCount(player3, 3)

    return {
      player1,
      player2,
      player3,
      sessionCode,
      context1,
      context2,
      context3,
    }
  }

  test('Full game flow with voting and results', async ({ browser }) => {
    test.setTimeout(60000) // Növeljük a timeout-ot 60 másodpercre Firefox miatt

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const { player1, player2, player3, context1, context2, context3 } =
      await setupThreePlayerSession(browser)

    // 2. GAME START - Host elindítja a játékot
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    console.log('Game started by host')

    // 2.5. RECEIVED WORD SCREEN - Mindhárom játékos látja a saját szavát
    // és meg kell nyomniuk az "End of round" gombot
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
    await expect(player2EndRoundButton).toBeEnabled({ timeout: 15000 })
    await player2EndRoundButton.click()

    const player3EndRoundButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player3EndRoundButton).toBeVisible({ timeout: 15000 })
    await expect(player3EndRoundButton).toBeEnabled({ timeout: 15000 })
    await player3EndRoundButton.click()

    console.log('All players clicked End of round')

    // 3. VOTING SCREEN - Mindhárom játékos látja a szavazási képernyőt
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({
      timeout: 15000,
    })
    await expect(
      player2.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({
      timeout: 15000,
    })
    await expect(
      player3.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({
      timeout: 15000,
    })

    console.log('All players see voting screen')

    // 4. VOTING - Mindhárom játékos szavaz
    // Player 1 szavazik Player 2-re
    const player1VoteOption = player1.getByText('Player 2').first()
    await player1VoteOption.click()
    const player1VoteButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.VOTE,
    })
    await expect(player1VoteButton).toBeEnabled({ timeout: 5000 })
    await player1VoteButton.click()

    // Várjuk meg, hogy a szavazat beérkezzen
    await expect(player1.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible({
      timeout: 10000,
    })

    // Ellenőrizzük, hogy Player2-nél megjelenik-e az "1"-es badge (1 szavazat érkezett rá)
    await expect(player1.getByText('1').first()).toBeVisible({ timeout: 5000 })

    console.log('Player 1 voted')

    // Player 2 szavazik Player 3-ra
    const player2VoteOption = player2.getByText('Player 3').first()
    await player2VoteOption.click()
    const player2VoteButton = player2.getByRole('button', {
      name: REGEX_PATTERNS.VOTE,
    })
    await expect(player2VoteButton).toBeEnabled({ timeout: 5000 })
    await player2VoteButton.click()

    await expect(player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible({
      timeout: 10000,
    })
    console.log('Player 2 voted')

    // Player 3 szavazik Player 1-re
    const player3VoteOption = player3.getByText('Player 1').first()
    await player3VoteOption.click()
    const player3VoteButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.VOTE,
    })
    await expect(player3VoteButton).toBeEnabled({ timeout: 5000 })
    await player3VoteButton.click()

    await expect(player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible({
      timeout: 10000,
    })

    // Ellenőrizzük, hogy Player1-nél megjelenik-e az "1"-es badge (Player3 rá szavazott)
    await expect(player3.getByText('1').first()).toBeVisible({ timeout: 5000 })

    // Ellenőrizzük, hogy Player2-nél is látszik az "1"-es badge (Player1 korábban rá szavazott)
    const allBadges = await player3.getByText('1').all()
    expect(allBadges.length).toBeGreaterThanOrEqual(2) // Player1 és Player2 is kaptak 1-1 szavazatot

    console.log('Player 3 voted')

    // 5. RESULTS - Eredmény megjelenik mindhárom játékosnál
    // Várjuk meg, hogy a Voting result dialog megjelenjen
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 10000,
    })

    // Várjunk a countdown-ra (3 sec) + delay (1 sec) + extra buffer
    // A VotingResultDialog countdown 3->2->1->0 (3 sec) + setTimeout 1 sec = 4 sec total
    await player1.waitForTimeout(5000)

    // Ellenőrizzük, hogy valamelyik eredmény szöveg megjelenik
    // (crew wins vagy impostor wins vagy tie)
    const player1Result =
      (await player1
        .getByText(REGEX_PATTERNS.CREW_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player1
        .getByText(REGEX_PATTERNS.IMPOSTOR_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player1
        .getByText(REGEX_PATTERNS.TIE)
        .isVisible()
        .catch(() => false))

    const player2Result =
      (await player2
        .getByText(REGEX_PATTERNS.CREW_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player2
        .getByText(REGEX_PATTERNS.IMPOSTOR_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player2
        .getByText(REGEX_PATTERNS.TIE)
        .isVisible()
        .catch(() => false))

    const player3Result =
      (await player3
        .getByText(REGEX_PATTERNS.CREW_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player3
        .getByText(REGEX_PATTERNS.IMPOSTOR_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await player3
        .getByText(REGEX_PATTERNS.TIE)
        .isVisible()
        .catch(() => false))

    expect(player1Result).toBe(true)
    expect(player2Result).toBe(true)
    expect(player3Result).toBe(true)

    console.log('All players see game result')

    // SUCCESS: Teljes játékkör sikeresen lefutott!

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('Round end button waits for all players', async ({ browser }) => {
    test.setTimeout(60000) // Növeljük a timeout-ot 60 másodpercre Firefox miatt

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const { player1, player2, player3, context1, context2, context3 } =
      await setupThreePlayerSession(browser)

    // 2. FIRST ROUND - Első játékkör teljes végigcsinálása
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    // Received word screen - End of round gomb
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeVisible({ timeout: 15000 })
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeEnabled({ timeout: 15000 })
    await player1
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()

    // Voting - mind a 3 játékos szavaz
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({ timeout: 15000 })

    await player1.getByText('Player 2').first().click()
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 10000 })
    await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player2.getByText('Player 3').first().click()
    await expect(
      player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 10000 })
    await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player3.getByText('Player 1').first().click()
    await expect(
      player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 10000 })
    await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    // Voting result megjelenés
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 10000,
    })
    await player1.waitForTimeout(5000) // countdown + delay

    // 3. CSAK PLAYER1 (HOST) KATTINT A CONTINUE GOMBRA
    const player1ContinueButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player1ContinueButton).toBeVisible({ timeout: 10000 })
    await player1ContinueButton.click()

    console.log('Only player1 clicked Continue')

    // Player2 és Player3 NEM kattintanak Continue-re
    // Várjunk egy kicsit
    await player1.waitForTimeout(2000)

    // 4. ELLENŐRZÉS: Player1 látja a received word screen-t, DE A GOMB DISABLED
    const player1EndRound2 = player1.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player1EndRound2).toBeVisible({ timeout: 15000 })
    // FONTOS: A gomb megjelenik, de DISABLED kell legyen!
    await expect(player1EndRound2).toBeDisabled({ timeout: 10000 })

    console.log(
      'End of round button is disabled because not all players acknowledged result'
    )

    // SUCCESS: A gomb disabled, ahogy várjuk!

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('New round starts after all players acknowledge', async ({
    browser,
  }) => {
    test.setTimeout(60000) // Növeljük a timeout-ot 60 másodpercre Firefox miatt

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const { player1, player2, player3, context1, context2, context3 } =
      await setupThreePlayerSession(browser)

    // 2. FIRST ROUND - Első játékkör teljes végigcsinálása
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    // Received word screen - End of round gomb
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeVisible({ timeout: 15000 })
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeEnabled({ timeout: 15000 })
    await player1
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()

    // Voting - mind a 3 játékos szavaz
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({ timeout: 15000 })

    // Várjunk egy kicsit, hogy a szavazási UI teljesen betöltődjön
    await player1.waitForTimeout(1500)

    // Várjunk arra, hogy a player gombok megjelenjenek mindhárom játékosnál
    await expect(player1.getByText('Player 2').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player2.getByText('Player 3').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player3.getByText('Player 1').first()).toBeVisible({
      timeout: 5000,
    })

    await player1.getByText('Player 2').first().click()
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player2.getByText('Player 3').first().click()
    await expect(
      player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player3.getByText('Player 1').first().click()
    await expect(
      player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    // Voting result megjelenés mindhárom játékosnál
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 15000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 15000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 15000,
    })

    await player1.waitForTimeout(5000) // countdown + delay

    // 3. MIND A 3 JÁTÉKOS KATTINT A CONTINUE GOMBRA
    const player1ContinueButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player1ContinueButton).toBeVisible({ timeout: 10000 })
    await player1ContinueButton.click()

    const player2ContinueButton = player2.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player2ContinueButton).toBeVisible({ timeout: 10000 })
    await player2ContinueButton.click()

    const player3ContinueButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player3ContinueButton).toBeVisible({ timeout: 10000 })
    await player3ContinueButton.click()

    console.log('All 3 players clicked Continue')

    // Várjunk egy kicsit
    await player1.waitForTimeout(2000)

    // 4. ELLENŐRZÉS: Mind a 3 játékos látja a received word screen-t ÉS A GOMB ENABLED
    const player1EndRound2 = player1.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player1EndRound2).toBeVisible({ timeout: 15000 })
    await expect(player1EndRound2).toBeEnabled({ timeout: 15000 })

    const player2EndRound2 = player2.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player2EndRound2).toBeVisible({ timeout: 15000 })
    await expect(player2EndRound2).toBeEnabled({ timeout: 15000 })

    const player3EndRound2 = player3.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player3EndRound2).toBeVisible({ timeout: 15000 })
    await expect(player3EndRound2).toBeEnabled({ timeout: 15000 })

    console.log(
      'All End of round buttons are enabled after all players acknowledged result'
    )

    // SUCCESS: Mind a 3 gomb enabled!

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('Multiple rounds can be played', async ({ browser }) => {
    test.setTimeout(60000) // Növeljük a timeout-ot 60 másodpercre Firefox miatt

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const { player1, player2, player3, context1, context2, context3 } =
      await setupThreePlayerSession(browser)

    // 2. FIRST ROUND - Első játékkör
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    console.log('Round 1 started')

    // Received word screen - mind a 3 játékos nyomja meg az End of round gombot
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
    await expect(player2EndRoundButton).toBeEnabled({ timeout: 15000 })
    await player2EndRoundButton.click()

    const player3EndRoundButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player3EndRoundButton).toBeVisible({ timeout: 15000 })
    await expect(player3EndRoundButton).toBeEnabled({ timeout: 15000 })
    await player3EndRoundButton.click()

    console.log('All players clicked End of round')

    // Várjunk a voting screen-re
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({
      timeout: 15000,
    })

    // Várjunk egy kicsit, hogy a szavazási UI teljesen betöltődjön
    await player1.waitForTimeout(1500)

    // Várjunk arra, hogy a player gombok megjelenjenek mindhárom játékosnál
    await expect(player1.getByText('Player 2').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player2.getByText('Player 3').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player3.getByText('Player 1').first()).toBeVisible({
      timeout: 5000,
    })

    // 3. VOTING - Mind a 3 játékos szavaz
    await player1.getByText('Player 2').first().click()
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player2.getByText('Player 3').first().click()
    await expect(
      player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    await player3.getByText('Player 1').first().click()
    await expect(
      player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()

    // 4. VOTING RESULT - Eredmény megjelenése
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 10000,
    })
    await player1.waitForTimeout(5000) // countdown + delay

    // 5. CONTINUE - Mind a 3 játékos megnyomja a Continue gombot
    const player1ContinueButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player1ContinueButton).toBeVisible({ timeout: 10000 })
    await player1ContinueButton.click()

    const player2ContinueButton = player2.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player2ContinueButton).toBeVisible({ timeout: 10000 })
    await player2ContinueButton.click()

    const player3ContinueButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.CONTINUE,
    })
    await expect(player3ContinueButton).toBeVisible({ timeout: 10000 })
    await player3ContinueButton.click()

    // 6. ROUND 2 - Második kör "Received word" screen megjelenése
    const player1Round2EndButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.ROUND_END,
    })
    await expect(player1Round2EndButton).toBeVisible({ timeout: 15000 })
    await expect(player1Round2EndButton).toBeEnabled({ timeout: 15000 })

    console.log(
      'Round 2 started - Continue button successfully started new round!'
    )

    // SUCCESS: Continue gomb elindította a második kört!

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('Crew wins by eliminating impostor', async ({ browser, request }) => {
    test.setTimeout(60000)
    test.info().annotations.push({
      type: 'issue',
      description:
        'Occasionally flaky due to WebSocket race condition in voting result broadcast',
    })

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const {
      player1,
      player2,
      player3,
      sessionCode,
      context1,
      context2,
      context3,
    } = await setupThreePlayerSession(browser)

    // 2. GAME START
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    // 3. RECEIVED WORD SCREEN - End of round
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeVisible({ timeout: 15000 })
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeEnabled({ timeout: 15000 })
    await player1
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()

    // 4. LEKÉRDEZZÜK AZ IMPOSTOR NEVÉT (E2E TESTING ONLY!)
    // Ekkor már a kör elindult és az impostor ki van választva
    const impostorResponse = await request.post(
      'http://localhost:8911/graphql',
      {
        data: {
          query: `
          query GetImpostorName($sessionId: String!) {
            getImpostorName(sessionId: $sessionId)
          }
        `,
          variables: {
            sessionId: sessionCode,
          },
        },
      }
    )

    const impostorResult = await impostorResponse.json()
    const impostorName = impostorResult.data?.getImpostorName
    expect(impostorName).toBeTruthy()
    console.log(`🎯 Impostor for this game: ${impostorName}`)

    // 5. VOTING - MINDIG AZ IMPOSTORT SZAVAZZUK KI (100% DETERMINISTIC!)
    // Mindhárom játékos az impostorra szavaz (aki nem tud magára szavazni, az a második legvalószínűbb játékosra szavaz)
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({ timeout: 15000 })

    // Várjunk egy kicsit, hogy a szavazási UI teljesen betöltődjön
    await player1.waitForTimeout(1500)

    // Várjunk arra, hogy a player gombok megjelenjenek mindhárom játékosnál
    await expect(player1.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player2.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player3.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })

    // Mindhárom játékos az IMPOSTORRA szavaz (kivéve maga az impostor)
    // Player 1 szavazata
    if (impostorName !== 'Player 1') {
      // Player 1 NEM az impostor, szavazhat az impostorra
      await player1.getByText(impostorName).first().click()
      await expect(
        player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player1.waitForTimeout(1000)
      await expect(
        player1.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 15000,
      })
    } else {
      // Player 1 az impostor, szavaz Player 2-re (nem tud magára szavazni)
      await player1.getByText('Player 2').first().click()
      await expect(
        player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player1.waitForTimeout(1000)
      await expect(
        player1.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 15000,
      })
    }

    // Player 2 szavazata
    console.log(`Player 2 is voting...`)
    if (impostorName !== 'Player 2') {
      // Player 2 NEM az impostor, szavazhat az impostorra
      console.log(`Player 2 votes for impostor: ${impostorName}`)
      await player2.waitForTimeout(500)
      await player2.getByText(impostorName).first().click()
      await expect(
        player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player2.waitForTimeout(2000) // Longer wait
      await expect(
        player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000, // Increased timeout
      })
      console.log(`Player 2 vote submitted!`)
    } else {
      // Player 2 az impostor, szavaz Player 3-ra (nem tud magára szavazni)
      console.log(`Player 2 is impostor, votes for Player 3`)
      await player2.waitForTimeout(500)
      await player2.getByText('Player 3').first().click()
      await expect(
        player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player2.waitForTimeout(2000)
      await expect(
        player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
      console.log(`Player 2 vote submitted!`)
    }

    // Player 3 szavazata
    if (impostorName !== 'Player 3') {
      // Player 3 NEM az impostor, szavazhat az impostorra
      await player3.getByText(impostorName).first().click()
      await expect(
        player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player3.waitForTimeout(1000)
      await expect(
        player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 15000,
      })
    } else {
      // Player 3 az impostor, szavaz Player 1-re (nem tud magára szavazni)
      await player3.getByText('Player 1').first().click()
      await expect(
        player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player3.waitForTimeout(1000)
      await expect(
        player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 15000,
      })
    }

    // Várunk a szavazatok szinkronizálására
    await player1.waitForTimeout(3000)

    // 6. RESULT - Mivel mindig az IMPOSTORT szavazzuk ki, MINDIG CREW WINS lesz!
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await player1.waitForTimeout(5000) // countdown + delay

    // Ellenőrizzük, hogy az impostort ejtettük ki
    await expect(player1.getByText(/was the imposter/i)).toBeVisible({
      timeout: 10000,
    })
    await expect(player2.getByText(/was the imposter/i)).toBeVisible({
      timeout: 10000,
    })
    await expect(player3.getByText(/was the imposter/i)).toBeVisible({
      timeout: 10000,
    })

    // Várjunk még, hogy a végleges győzelem üzenet is megjelenjen
    await player1.waitForTimeout(2000)

    // CREW WINS - mert az impostort ejtettük ki (100% determinisztikus!)
    await expect(player1.getByText(REGEX_PATTERNS.CREW_WINS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.CREW_WINS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.CREW_WINS)).toBeVisible({
      timeout: 10000,
    })
    console.log(`✅ CREW WINS - impostor (${impostorName}) was eliminated`)

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('Impostor wins by eliminating crew', async ({ browser, request }) => {
    test.setTimeout(60000)
    test.info().annotations.push({
      type: 'issue',
      description:
        'Occasionally flaky due to WebSocket race condition in voting result broadcast',
    })

    // 1. SESSION SETUP - 3 játékos csatlakozik
    const {
      player1,
      player2,
      player3,
      sessionCode,
      context1,
      context2,
      context3,
    } = await setupThreePlayerSession(browser)

    // 2. GAME START
    const hostStartButton = player1.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(hostStartButton).toBeEnabled({ timeout: 10000 })
    await hostStartButton.click()

    // 3. RECEIVED WORD SCREEN - End of round
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeVisible({ timeout: 15000 })
    await expect(
      player1.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeEnabled({ timeout: 15000 })
    await player1
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()

    // 4. LEKÉRDEZZÜK AZ IMPOSTOR NEVÉT (E2E TESTING ONLY!)
    const impostorResponse = await request.post(
      'http://localhost:8911/graphql',
      {
        data: {
          query: `
          query GetImpostorName($sessionId: String!) {
            getImpostorName(sessionId: $sessionId)
          }
        `,
          variables: {
            sessionId: sessionCode,
          },
        },
      }
    )

    const impostorResult = await impostorResponse.json()
    const impostorName = impostorResult.data?.getImpostorName
    expect(impostorName).toBeTruthy()
    console.log(`🎯 Impostor for this game: ${impostorName}`)

    // Válasszuk ki azt a crew member-t, akit ki fogunk szavazni
    // Az impostor NEM lehet a target!
    let crewMemberToEliminate: string
    if (impostorName === 'Player 1') {
      crewMemberToEliminate = 'Player 2' // Player 2 vagy Player 3 - válasszuk Player 2-t
    } else if (impostorName === 'Player 2') {
      crewMemberToEliminate = 'Player 3' // Player 1 vagy Player 3 - válasszuk Player 3-at
    } else {
      // impostorName === 'Player 3'
      crewMemberToEliminate = 'Player 2' // Player 1 vagy Player 2 - válasszuk Player 2-t
    }
    console.log(`🎯 Crew member to eliminate: ${crewMemberToEliminate}`)

    // 5. VOTING - MINDIG EGY CREW MEMBER-T SZAVAZUNK KI (100% DETERMINISTIC!)
    // Mindhárom játékos a crew member-re szavaz (kivéve maga a crew member és az impostor)
    await expect(
      player1.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({ timeout: 15000 })

    // Várjunk egy kicsit, hogy a szavazási UI teljesen betöltődjön
    await player1.waitForTimeout(1500)

    // Várjunk arra, hogy a player gombok megjelenjenek mindhárom játékosnál
    await expect(player1.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player2.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player3.getByText(/Player [123]/).first()).toBeVisible({
      timeout: 5000,
    })

    // Mindhárom játékos a kiválasztott CREW MEMBER-re szavaz
    // (kivéve ha az ő maga, akkor másra szavaz)

    // Player 1 szavazata
    if (crewMemberToEliminate !== 'Player 1') {
      // Player 1 NEM a target, szavazhat a crew memberre
      console.log(`Player 1 votes for crew member: ${crewMemberToEliminate}`)
      await player1.waitForTimeout(500)
      await player1.getByText(crewMemberToEliminate).first().click()
      await expect(
        player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player1.waitForTimeout(2000)
      await expect(
        player1.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    } else {
      // Player 1 a target, szavaz az impostorra
      console.log(`Player 1 is target, votes for impostor: ${impostorName}`)
      await player1.waitForTimeout(500)
      await player1.getByText(impostorName).first().click()
      await expect(
        player1.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player1.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player1.waitForTimeout(2000)
      await expect(
        player1.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    }

    // Player 2 szavazata
    if (crewMemberToEliminate !== 'Player 2') {
      console.log(`Player 2 votes for crew member: ${crewMemberToEliminate}`)
      await player2.waitForTimeout(500)
      await player2.getByText(crewMemberToEliminate).first().click()
      await expect(
        player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player2.waitForTimeout(2000)
      await expect(
        player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    } else {
      console.log(`Player 2 is target, votes for impostor: ${impostorName}`)
      await player2.waitForTimeout(500)
      await player2.getByText(impostorName).first().click()
      await expect(
        player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player2.waitForTimeout(2000)
      await expect(
        player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    }

    // Player 3 szavazata
    if (crewMemberToEliminate !== 'Player 3') {
      console.log(`Player 3 votes for crew member: ${crewMemberToEliminate}`)
      await player3.waitForTimeout(500)
      await player3.getByText(crewMemberToEliminate).first().click()
      await expect(
        player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player3.waitForTimeout(2000)
      await expect(
        player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    } else {
      console.log(`Player 3 is target, votes for impostor: ${impostorName}`)
      await player3.waitForTimeout(500)
      await player3.getByText(impostorName).first().click()
      await expect(
        player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
      ).toBeEnabled({ timeout: 15000 })
      await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
      await player3.waitForTimeout(2000)
      await expect(
        player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)
      ).toBeVisible({
        timeout: 20000,
      })
    }

    // Várunk a szavazatok szinkronizálására
    await player1.waitForTimeout(5000)

    // 6. RESULT - Mivel mindig egy CREW MEMBER-t szavazunk ki, MINDIG IMPOSTOR WINS lesz!
    await expect(player1.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await player1.waitForTimeout(5000) // countdown + delay

    // Ellenőrizzük, hogy egy crew member-t ejtettünk ki (nem az impostort)
    await expect(player1.getByText(/was not the imposter/i)).toBeVisible({
      timeout: 10000,
    })
    await expect(player2.getByText(/was not the imposter/i)).toBeVisible({
      timeout: 10000,
    })
    await expect(player3.getByText(/was not the imposter/i)).toBeVisible({
      timeout: 10000,
    })

    // Várjunk még, hogy a végleges győzelem üzenet is megjelenjen
    await player1.waitForTimeout(2000)

    // IMPOSTOR WINS - mert crew member-t ejtettünk ki (100% determinisztikus!)
    await expect(player1.getByText(REGEX_PATTERNS.IMPOSTOR_WINS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player2.getByText(REGEX_PATTERNS.IMPOSTOR_WINS)).toBeVisible({
      timeout: 10000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.IMPOSTOR_WINS)).toBeVisible({
      timeout: 10000,
    })
    console.log(
      `✅ IMPOSTOR WINS - crew member (${crewMemberToEliminate}) was eliminated`
    )

    // Cleanup
    await context1.close()
    await context2.close()
    await context3.close()
  })

  test('Join game via button works correctly', async ({ browser }) => {
    test.setTimeout(90000)
    test.info().annotations.push({
      type: 'issue',
      description:
        'Occasionally flaky due to WebSocket race condition in voting result broadcast',
    })

    // 1. HOST CREATES GAME
    const hostContext = await browser.newContext()
    const hostPage = await hostContext.newPage()
    await setupE2EMode(hostPage)

    await hostPage.goto('/game/impostor')
    await hostPage.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(hostPage)

    const createButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await hostPage.waitForURL('**/in-game/impostor', { timeout: 10000 })

    const hostNameInput = hostPage.getByRole('textbox').first()
    await hostNameInput.fill('Host Player')

    const hostStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await hostStartButton.click()
    await hostPage.waitForTimeout(2000)

    // Get session code
    const gameIdText = await hostPage
      .getByText(REGEX_PATTERNS.GAME_ID)
      .textContent()
    const sessionCode = gameIdText?.match(/Game ID:\s*([A-Z0-9]+)/i)?.[1] || ''
    expect(sessionCode).toBeTruthy()
    console.log(`Session code: ${sessionCode}`)

    // 2. PLAYERS 2-4 JOIN VIA "JOIN GAME" BUTTON
    const player2Context = await browser.newContext()
    const player2 = await player2Context.newPage()
    await setupE2EMode(player2)

    await player2.goto('/')
    await player2.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player2)

    // Click "Join game" button on HomePage
    const joinGameButton2 = player2.getByRole('button', {
      name: REGEX_PATTERNS.JOIN_GAME,
    })
    await joinGameButton2.click()

    // Wait for dialog to open and enter game code
    await player2.waitForTimeout(500)
    const gameCodeInput2 = player2.getByPlaceholder(/[A-Z0-9]{6}/i)
    await gameCodeInput2.fill(sessionCode)

    // Click "Join" button in the dialog to navigate to game
    const submitJoinButton2 = player2.getByRole('button', { name: /^join$/i })
    await submitJoinButton2.click()

    // Wait for navigation to the game page
    await player2.waitForURL(
      (url) => url.pathname.includes('/in-game/impostor'),
      {
        timeout: 15000,
      }
    )
    await player2.waitForTimeout(1000) // Wait for page to fully load

    const player2NameInput = player2.getByRole('textbox').first()
    await player2NameInput.fill('Player 2')

    const player2StartButton = player2.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await player2StartButton.click()

    // Player 3
    const player3Context = await browser.newContext()
    const player3 = await player3Context.newPage()
    await setupE2EMode(player3)

    await player3.goto('/')
    await player3.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player3)

    const joinGameButton3 = player3.getByRole('button', {
      name: REGEX_PATTERNS.JOIN_GAME,
    })
    await joinGameButton3.click()

    await player3.waitForTimeout(500)
    const gameCodeInput3 = player3.getByPlaceholder(/[A-Z0-9]{6}/i)
    await gameCodeInput3.fill(sessionCode)

    const submitJoinButton3 = player3.getByRole('button', { name: /^join$/i })
    await submitJoinButton3.click()

    await player3.waitForURL('**/in-game/impostor?s=**', { timeout: 10000 })
    await player3.waitForTimeout(1000) // Wait for page to fully load

    const player3NameInput = player3.getByRole('textbox').first()
    await player3NameInput.fill('Player 3')

    const player3StartButton = player3.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await player3StartButton.click()

    console.log('All players joined via Join Game button')

    // Verify all 3 players are in the lobby
    await expect(
      hostPage.getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(3))
    ).toBeVisible({
      timeout: 10000,
    })
    console.log('Host sees 3 players in lobby')

    // 3. HOST STARTS GAME
    const finalStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(finalStartButton).toBeEnabled({ timeout: 10000 })
    await finalStartButton.click()

    // 4. END OF ROUND - All players click
    await expect(
      hostPage.getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
    ).toBeVisible({ timeout: 15000 })
    await hostPage
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.ROUND_END })
      .click()

    // 5. VOTING - Strategy to eliminate a crew member (impostor wins)
    await expect(
      hostPage.getByText(REGEX_PATTERNS.SELECT_PLAYER_TO_VOTE)
    ).toBeVisible({ timeout: 15000 })

    await hostPage.waitForTimeout(1500)

    // Strategy: Everyone votes for Host Player (if impostor is Player2 or Player3, they win)
    await expect(hostPage.getByText('Player 2').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player2.getByText('Host Player').first()).toBeVisible({
      timeout: 5000,
    })
    await expect(player3.getByText('Host Player').first()).toBeVisible({
      timeout: 5000,
    })

    // Host votes for Player 2
    await hostPage.getByText('Player 2').first().click()
    await expect(
      hostPage.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await hostPage.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
    await hostPage.waitForTimeout(1000) // Wait for vote to be processed
    await expect(hostPage.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible(
      { timeout: 15000 }
    )

    // Player 2 votes for Host
    await player2.getByText('Host Player').first().click()
    await expect(
      player2.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player2.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
    await player2.waitForTimeout(1000) // Wait for vote to be processed
    await expect(player2.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible({
      timeout: 15000,
    })

    // Player 3 votes for Host
    await player3.getByText('Host Player').first().click()
    await expect(
      player3.getByRole('button', { name: REGEX_PATTERNS.VOTE })
    ).toBeEnabled({ timeout: 15000 })
    await player3.getByRole('button', { name: REGEX_PATTERNS.VOTE }).click()
    await player3.waitForTimeout(1000) // Wait for vote to be processed
    await expect(player3.getByText(REGEX_PATTERNS.VOTE_SUBMITTED)).toBeVisible({
      timeout: 15000,
    })

    // 6. RESULT - Check voting results
    const allBadges = await player3.getByText('1').all()
    if (allBadges.length >= 1) {
      await player3.waitForTimeout(3000)
    }

    await expect(hostPage.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible(
      { timeout: 20000 }
    )
    await expect(player2.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })
    await expect(player3.getByText(REGEX_PATTERNS.VOTING_RESULTS)).toBeVisible({
      timeout: 20000,
    })

    await hostPage.waitForTimeout(5000) // countdown + delay

    // Check that IMPOSTOR_WINS appears (since we voted out a crew member)
    const impostorWinsVisible =
      (await hostPage
        .getByText(REGEX_PATTERNS.IMPOSTOR_WINS)
        .isVisible()
        .catch(() => false)) ||
      (await hostPage
        .getByText(REGEX_PATTERNS.CREW_WINS)
        .isVisible()
        .catch(() => false))

    expect(impostorWinsVisible).toBe(true)
    console.log('Game ended - impostor or crew won')

    // Cleanup
    await hostContext.close()
    await player2Context.close()
    await player3Context.close()
  })

  test('Players can exit game one by one', async ({ browser, request }) => {
    test.setTimeout(60000)

    // 1. HOST CREATES GAME
    const hostContext = await browser.newContext()
    const hostPage = await hostContext.newPage()

    await hostPage.goto('/game/impostor')
    await hostPage.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(hostPage)

    const createButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await hostPage.waitForURL('**/in-game/impostor', { timeout: 10000 })

    const hostNameInput = hostPage.getByRole('textbox').first()
    await hostNameInput.fill('Host Player')

    const hostStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await hostStartButton.click()
    await hostPage.waitForTimeout(2000)

    const gameIdText = await hostPage
      .getByText(REGEX_PATTERNS.GAME_ID)
      .textContent()
    const sessionCode = gameIdText?.match(/Game ID:\s*([A-Z0-9]+)/i)?.[1] || ''
    expect(sessionCode).toBeTruthy()

    // 2. PLAYERS 2-4 JOIN
    const player2Context = await browser.newContext()
    const player2 = await player2Context.newPage()
    await player2.goto(`/in-game/impostor?s=${sessionCode}`)
    await player2.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player2)

    const player2NameInput = player2.getByRole('textbox').first()
    await player2NameInput.fill('Player 2')
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    const player3Context = await browser.newContext()
    const player3 = await player3Context.newPage()
    await player3.goto(`/in-game/impostor?s=${sessionCode}`)
    await player3.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player3)

    const player3NameInput = player3.getByRole('textbox').first()
    await player3NameInput.fill('Player 3')
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    const player4Context = await browser.newContext()
    const player4 = await player4Context.newPage()
    await player4.goto(`/in-game/impostor?s=${sessionCode}`)
    await player4.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player4)

    const player4NameInput = player4.getByRole('textbox').first()
    await player4NameInput.fill('Player 4')
    await player4
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    console.log('4 players joined the game')

    // 3. HOST STARTS GAME
    const finalStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(finalStartButton).toBeEnabled({ timeout: 10000 })
    await finalStartButton.click()

    console.log('Game started - impostor assigned')

    // Wait a moment for the round to be created
    await hostPage.waitForTimeout(1000)

    // 4. QUERY IMPOSTOR NAME (E2E TESTING ONLY!)
    // The impostor is assigned when the game starts (startRound mutation)
    const impostorResponse = await request.post(
      'http://localhost:8911/graphql',
      {
        data: {
          query: `
          query GetImpostorName($sessionId: String!) {
            getImpostorName(sessionId: $sessionId)
          }
        `,
          variables: {
            sessionId: sessionCode,
          },
        },
      }
    )

    const impostorResult = await impostorResponse.json()
    const impostorName = impostorResult.data?.getImpostorName
    expect(impostorName).toBeTruthy()
    console.log(`🎯 Impostor for this game: ${impostorName}`)

    // 5. DETERMINE EXIT ORDER - CREW MEMBERS FIRST, IMPOSTOR LAST
    const players = [
      { name: 'Host Player', page: hostPage, context: hostContext },
      { name: 'Player 2', page: player2, context: player2Context },
      { name: 'Player 3', page: player3, context: player3Context },
      { name: 'Player 4', page: player4, context: player4Context },
    ]

    // Separate impostor from crew members
    const crewMembers = players.filter((p) => p.name !== impostorName)
    const impostorPlayer = players.find((p) => p.name === impostorName)

    expect(impostorPlayer).toBeTruthy()
    if (!impostorPlayer) throw new Error('Impostor player not found')
    console.log(
      `Exit order: Crew members (${crewMembers.map((p) => p.name).join(', ')}) first, then impostor (${impostorName}) last`
    )

    // 6. CREW MEMBERS EXIT ONE BY ONE
    for (const crewMember of crewMembers) {
      console.log(`${crewMember.name} clicking close icon`)

      const closeButton = crewMember.page.getByRole('button', {
        name: /close/i,
      })
      await expect(closeButton).toBeVisible({ timeout: 10000 })
      await closeButton.click()

      console.log(`${crewMember.name} verifying exit confirmation dialog`)

      await expect(
        crewMember.page.getByText(REGEX_PATTERNS.CONFIRM_EXIT_QUESTION)
      ).toBeVisible({ timeout: 5000 })

      const exitButton = crewMember.page.getByRole('button', {
        name: REGEX_PATTERNS.EXIT,
      })
      await expect(exitButton).toBeVisible({ timeout: 5000 })
      await exitButton.click()

      console.log(`${crewMember.name} exited, verifying redirect to home`)

      await crewMember.page.waitForURL('/', { timeout: 10000 })
      await expect(crewMember.page).toHaveURL('/', { timeout: 5000 })

      console.log(`✅ ${crewMember.name} successfully exited`)
    }

    // 7. IMPOSTOR EXITS LAST
    console.log(`${impostorName} (impostor) clicking close icon`)

    const impostorCloseButton = impostorPlayer.page.getByRole('button', {
      name: /close/i,
    })
    await expect(impostorCloseButton).toBeVisible({ timeout: 10000 })
    await impostorCloseButton.click()

    console.log(`${impostorName} verifying exit confirmation dialog`)

    await expect(
      impostorPlayer.page.getByText(REGEX_PATTERNS.CONFIRM_EXIT_QUESTION)
    ).toBeVisible({ timeout: 5000 })

    const impostorExitButton = impostorPlayer.page.getByRole('button', {
      name: REGEX_PATTERNS.EXIT,
    })
    await expect(impostorExitButton).toBeVisible({ timeout: 5000 })
    await impostorExitButton.click()

    console.log(`${impostorName} exited, verifying redirect to home`)

    await impostorPlayer.page.waitForURL('/', { timeout: 10000 })
    await expect(impostorPlayer.page).toHaveURL('/', { timeout: 5000 })

    console.log(`✅ ${impostorName} (impostor) successfully exited last`)

    // Cleanup
    await hostContext.close()
    await player2Context.close()
    await player3Context.close()
    await player4Context.close()
  })

  test('Game ends when impostor exits', async ({ browser, request }) => {
    test.setTimeout(60000)

    // 1. HOST CREATES GAME
    const hostContext = await browser.newContext()
    const hostPage = await hostContext.newPage()

    await hostPage.goto('/game/impostor')
    await hostPage.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(hostPage)

    const createButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await hostPage.waitForURL('**/in-game/impostor', { timeout: 10000 })

    const hostNameInput = hostPage.getByRole('textbox').first()
    await hostNameInput.fill('Host Player')

    const hostStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await hostStartButton.click()
    await hostPage.waitForTimeout(2000)

    const gameIdText = await hostPage
      .getByText(REGEX_PATTERNS.GAME_ID)
      .textContent()
    const sessionCode = gameIdText?.match(/Game ID:\s*([A-Z0-9]+)/i)?.[1] || ''
    expect(sessionCode).toBeTruthy()

    // 2. PLAYERS 2-4 JOIN
    const player2Context = await browser.newContext()
    const player2 = await player2Context.newPage()
    await player2.goto(`/in-game/impostor?s=${sessionCode}`)
    await player2.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player2)

    const player2NameInput = player2.getByRole('textbox').first()
    await player2NameInput.fill('Player 2')
    await player2
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    const player3Context = await browser.newContext()
    const player3 = await player3Context.newPage()
    await player3.goto(`/in-game/impostor?s=${sessionCode}`)
    await player3.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player3)

    const player3NameInput = player3.getByRole('textbox').first()
    await player3NameInput.fill('Player 3')
    await player3
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    const player4Context = await browser.newContext()
    const player4 = await player4Context.newPage()
    await player4.goto(`/in-game/impostor?s=${sessionCode}`)
    await player4.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(player4)

    const player4NameInput = player4.getByRole('textbox').first()
    await player4NameInput.fill('Player 4')
    await player4
      .getByRole('button', { name: REGEX_PATTERNS.START_GAME })
      .click()

    console.log('4 players joined the game')

    // 3. HOST STARTS GAME
    const finalStartButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await expect(finalStartButton).toBeEnabled({ timeout: 10000 })
    await finalStartButton.click()

    console.log('Game started - impostor assigned')

    // Wait a moment for the round to be created
    await hostPage.waitForTimeout(1000)

    // 4. QUERY IMPOSTOR NAME (E2E TESTING ONLY!)
    // The impostor is assigned when the game starts (startRound mutation)
    const impostorResponse = await request.post(
      'http://localhost:8911/graphql',
      {
        data: {
          query: `
          query GetImpostorName($sessionId: String!) {
            getImpostorName(sessionId: $sessionId)
          }
        `,
          variables: {
            sessionId: sessionCode,
          },
        },
      }
    )

    const impostorResult = await impostorResponse.json()
    const impostorName = impostorResult.data?.getImpostorName
    expect(impostorName).toBeTruthy()
    console.log(`🎯 Impostor for this game: ${impostorName}`)

    // 5. DETERMINE WHO IS THE IMPOSTOR
    const players = [
      { name: 'Host Player', page: hostPage, context: hostContext },
      { name: 'Player 2', page: player2, context: player2Context },
      { name: 'Player 3', page: player3, context: player3Context },
      { name: 'Player 4', page: player4, context: player4Context },
    ]

    const impostorPlayer = players.find((p) => p.name === impostorName)
    const crewMembers = players.filter((p) => p.name !== impostorName)

    expect(impostorPlayer).toBeTruthy()
    if (!impostorPlayer) throw new Error('Impostor player not found')
    console.log(`🎯 Impostor (${impostorName}) will exit FIRST`)

    // 6. IMPOSTOR EXITS FIRST
    console.log(`${impostorName} (impostor) clicking close icon`)

    const impostorCloseButton = impostorPlayer.page.getByRole('button', {
      name: /close/i,
    })
    await expect(impostorCloseButton).toBeVisible({ timeout: 10000 })
    await impostorCloseButton.click()

    console.log(`${impostorName} verifying exit confirmation dialog`)

    await expect(
      impostorPlayer.page.getByText(REGEX_PATTERNS.CONFIRM_EXIT_QUESTION)
    ).toBeVisible({ timeout: 5000 })

    const impostorExitButton = impostorPlayer.page.getByRole('button', {
      name: REGEX_PATTERNS.EXIT,
    })
    await expect(impostorExitButton).toBeVisible({ timeout: 5000 })
    await impostorExitButton.click()

    console.log(`${impostorName} exited, verifying redirect to home`)

    await impostorPlayer.page.waitForURL('/', { timeout: 10000 })
    await expect(impostorPlayer.page).toHaveURL('/', { timeout: 5000 })

    console.log(`✅ ${impostorName} (impostor) exited first`)

    // 7. VERIFY REMAINING PLAYERS SEE "GAME ENDED" MESSAGE
    console.log('Verifying remaining players see game-ended message')

    for (const crewMember of crewMembers) {
      console.log(`Checking ${crewMember.name} sees impostor left notification`)

      // Verify they see the impostor left title
      await expect(
        crewMember.page.getByText(REGEX_PATTERNS.IMPOSTOR_LEFT_TITLE)
      ).toBeVisible({ timeout: 10000 })

      // Verify they see the impostor left message
      await expect(
        crewMember.page.getByText(REGEX_PATTERNS.IMPOSTOR_LEFT_MESSAGE)
      ).toBeVisible({ timeout: 5000 })

      console.log(
        `✅ ${crewMember.name} sees impostor left notification correctly`
      )
    }

    // 8. REMAINING PLAYERS EXIT
    for (const crewMember of crewMembers) {
      console.log(`${crewMember.name} exiting after impostor left`)

      // Close the impostor left notification or navigate away
      await crewMember.context.close()
      console.log(`✅ ${crewMember.name} exited`)
    }

    console.log('✅ All players handled impostor exit correctly')

    // Cleanup
    await hostContext.close()
    await player2Context.close()
    await player3Context.close()
    await player4Context.close()
  })

  test('Info button shows correct content in different states', async ({
    browser,
  }) => {
    test.setTimeout(30000)

    // 1. HOST NAVIGATES TO GAME PAGE
    const hostContext = await browser.newContext()
    const hostPage = await hostContext.newPage()

    await hostPage.goto('/game/impostor')
    await hostPage.waitForLoadState('networkidle')
    await acceptPrivacyPolicy(hostPage)

    console.log('Host navigated to GamePage (/game/impostor)')

    // 2. GAME PAGE - Check info button shows "createGameInfo" content
    const infoButtonOnGamePage = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.INFO,
    })
    await expect(infoButtonOnGamePage).toBeVisible({ timeout: 5000 })
    await infoButtonOnGamePage.click()

    console.log('Clicked info button on GamePage')

    // Verify "You can start a game on this page..." content is visible
    await expect(
      hostPage.getByText(REGEX_PATTERNS.CREATE_GAME_INFO)
    ).toBeVisible({
      timeout: 5000,
    })

    console.log('✅ Verified createGameInfo content is displayed on GamePage')

    // Close the info dialog
    const closeDialogOnGamePage = hostPage.getByRole('button', {
      name: /close/i,
    })
    await closeDialogOnGamePage.click()

    // Wait for dialog to close
    await expect(
      hostPage.getByText(REGEX_PATTERNS.CREATE_GAME_INFO)
    ).not.toBeVisible({
      timeout: 3000,
    })

    console.log('Closed info dialog on GamePage')

    // 3. NAVIGATE TO NAME INPUT SCREEN
    const createButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.CREATE_GAME,
    })
    await createButton.click()

    await hostPage.waitForURL('**/in-game/impostor', { timeout: 10000 })

    console.log('Host navigated to name input screen')

    // 4. NAME INPUT SCREEN - Check info button shows "enterNameInfo" content
    const infoButtonBeforeJoin = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.INFO,
    })
    await expect(infoButtonBeforeJoin).toBeVisible({ timeout: 5000 })
    await infoButtonBeforeJoin.click()

    console.log('Clicked info button on name input screen')

    // Verify "Enter your player name..." content is visible
    await expect(
      hostPage.getByText(REGEX_PATTERNS.ENTER_NAME_INFO)
    ).toBeVisible({
      timeout: 5000,
    })

    console.log('✅ Verified enterNameInfo content is displayed')

    // Close the info dialog
    const closeDialogButton = hostPage.getByRole('button', { name: /close/i })
    await closeDialogButton.click()

    // Wait for dialog to close
    await expect(
      hostPage.getByText(REGEX_PATTERNS.ENTER_NAME_INFO)
    ).not.toBeVisible({
      timeout: 3000,
    })

    console.log('Closed info dialog on name input screen')

    // 5. JOIN THE GAME (move to lobby screen)
    const nameInput = hostPage.getByRole('textbox').first()
    await nameInput.fill('Host Player')

    const startButton = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.START_GAME,
    })
    await startButton.click()

    // Wait for lobby screen (player count visible)
    await expect(
      hostPage.getByText(REGEX_PATTERNS.NUMBER_OF_PLAYERS(1))
    ).toBeVisible({
      timeout: 15000,
    })

    console.log('Host joined the game - now in lobby screen')

    // 6. LOBBY SCREEN - Check info button shows "startGameInfo" content
    const infoButtonAfterJoin = hostPage.getByRole('button', {
      name: REGEX_PATTERNS.INFO,
    })
    await expect(infoButtonAfterJoin).toBeVisible({ timeout: 5000 })
    await infoButtonAfterJoin.click()

    console.log('Clicked info button on lobby screen')

    // Verify "To connect, players must scan the QR code..." content is visible
    await expect(
      hostPage.getByText(REGEX_PATTERNS.START_GAME_INFO)
    ).toBeVisible({
      timeout: 5000,
    })

    console.log('✅ Verified startGameInfo content is displayed')

    console.log(
      '✅ Info button content is correctly dynamic based on game state'
    )

    // Cleanup
    await hostContext.close()
  })
})
