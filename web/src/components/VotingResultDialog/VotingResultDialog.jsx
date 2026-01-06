/**
 * VOTING RESULT DIALOG - SZAVAZÁSI EREDMÉNY DIALÓGUS
 * ====================================================
 *
 * Ez a komponens a SZAVAZÁSI EREDMÉNYEK megjelenítését kezeli.
 * Tartalmazza a szavazatok számát, eliminált játékost, és countdown-ot.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Szavazatok számának megjelenítése (VoteListItem-ek)
 * 2. Countdown (3 másodperc) az eredmény üzenet megjelenítése előtt
 * 3. Eredmény üzenet: Impostor/Crew eliminálva vagy döntetlen
 * 4. "Continue" vagy "Back to Home" gomb (játék vége esetén)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: VotingDialogs):
 * - open: Dialógus megnyitva van-e?
 *   Forrás: VotingDialogs → showVotingResult state → itt
 * - onClose: Callback a dialógus bezárásakor
 *   Forrás: VotingDialogs → handleVotingResultClose → itt
 * - result: Szavazási eredmény objektum
 *   Forrás: VotingDialogs → votingResult state (useVotingFlow hook) → itt
 *   Tartalmaz:
 *     - eliminatedPlayerName: Ki lett eliminálva (string vagy null)
 *     - wasImpostor: Impostor volt-e (boolean)
 *     - isTie: Döntetlen-e (boolean)
 *     - gameOver: Vége van-e a játéknak (boolean)
 *     - voteCounts: Szavazatok száma játékosonként (array)
 *       Formátum: [{ playerId, playerName, votes }, ...]
 *
 * LOCAL STATE (useState):
 * - countdown: Visszaszámláló (3 → 2 → 1 → 0)
 *   Forrás: useState(1) - alapból 1 (de reset 3-ra)
 * - showResultMessage: Eredmény üzenet megjelenítése (false → true countdown után)
 *   Forrás: useState(false)
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → locales/*.json
 *   Használat: "votingResults", "votingTie", "impostorEliminated", "crewMemberEliminated", "backToHome", "continue"
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: DIALÓGUS MEGNYITÁSA (eredmények megjelenítése)
 * -------------------------------------------------------
 * 1. VotingDialogs open={true} prop-pal rendereli
 *    - result objektum: { eliminatedPlayerName, wasImpostor, isTie, gameOver, voteCounts }
 * 2. useEffect hook fut (open vagy result változás):
 *    a) setShowResultMessage(false) - eredmény üzenet elrejtése
 *    b) setCountdown(3) - countdown reset 3-ra
 *    c) shouldShowCountdown ellenőrzés:
 *       - Ha gameOver VAGY hasElimination VAGY isTie → countdown indul
 *       - Különben: nincs countdown (normál szavazás, nincs elimináció)
 * 3. UI renderelése:
 *    - "Voting Results" cím (Typography h2)
 *    - Szavazatok lista (VoteListItem-ek):
 *      - Rendezés: votes szerint csökkenő
 *      - Minden játékos: név + szavazatok száma
 *    - Countdown container (ha shouldShowCountdown):
 *      - CountdownDisplay komponens (3 → 2 → 1)
 *      - Eredmény üzenet (showResultMessage után)
 *    - "Continue" vagy "Back to Home" gomb (opacity 0 → 1 countdown után)
 *
 * FLOW 2: COUNTDOWN (3 másodperc visszaszámlálás)
 * ------------------------------------------------
 * 1. Countdown indul (setInterval):
 *    - Kezdés: countdown = 3
 *    - Időzítő: 1000ms (1 másodperc)
 * 2. Minden másodpercben:
 *    - countdown csökken: 3 → 2 → 1 → 0
 *    - CountdownDisplay megjelenít: "3", "2", "1"
 * 3. countdown === 0:
 *    - clearInterval() (időzítő leáll)
 *    - setTimeout 1000ms (1 másodperc várakozás)
 *    - setShowResultMessage(true) (eredmény üzenet megjelenik)
 * 4. Eredmény üzenet megjelenítése:
 *    - CountdownDisplay vált: számról → üzenetre
 *    - Üzenet típusok:
 *      - Döntetlen: "Voting Tie" (új szavazás következik)
 *      - Impostor eliminálva: "Impostor [name] eliminated!"
 *      - Crew eliminálva: "Crew member [name] eliminated"
 * 5. Gomb megjelenítése (fade-in):
 *    - opacity: 0 → 1 (transition: 0.3s)
 *    - pointerEvents: none → auto (kattintható lesz)
 *
 * FLOW 3: "CONTINUE" VAGY "BACK TO HOME" GOMB MEGNYOMÁSA
 * -------------------------------------------------------
 * 1. User megnyomja a gombot
 *    → onClick → onClose()
 * 2. onClose callback hívódik (VotingDialogs → handleVotingResultClose):
 *    a) acknowledgeVoteResult mutation (jelzi, hogy látta az eredményt)
 *    b) setShowVotingResult(false) - dialógus bezárása
 *    c) setShowWinnerSnackbar(false) - snackbar bezárása
 *    d) setResultRoundId(null) - round ID reset
 *    e) Navigálás (feltételektől függően):
 *       - Ha gameOver: navigate(routes.home()) - vissza a főoldalra
 *       - Ha eliminálva lettem: setShowEliminatedDialog(true) - eliminálva dialógus
 *       - Egyébként: onRoundEnd() - vissza a játékhoz (új kör)
 *
 * EREDMÉNY ÜZENET LOGIKA (getResultMessage):
 * ===========================================
 * - Ha isTie === true:
 *   → "Voting Tie" (döntetlen, új szavazás)
 * - Ha wasImpostor === true:
 *   → "Impostor [name] eliminated!" (impostor kiszavazva - crew nyerhet)
 * - Ha wasImpostor === false:
 *   → "Crew member [name] eliminated" (crew tag kiszavazva)
 *
 * COUNTDOWN LOGIKA (shouldShowCountdown):
 * ========================================
 * Countdown CSAK akkor jelenik meg, ha:
 * 1. gameOver === true (játék vége - crew vagy impostor nyert)
 * 2. hasElimination === true (valaki eliminálva lett)
 * 3. isTie === true (döntetlen - új szavazás)
 *
 * Countdown NEM jelenik meg, ha:
 * - Normál szavazás, de nincs elimináció (pl. mindenki egyformán szavazott)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * VotingResultDialog (szavazási eredmény dialógus)
 * └─ Dialog (alap dialógus komponens)
 *    ├─ "Voting Results" cím (Typography h2)
 *    ├─ Szavazatok lista (List)
 *    │  └─ VoteListItem komponensek (játékosonként)
 *    │     ├─ playerName: játékos neve
 *    │     ├─ votes: szavazatok száma
 *    │     └─ index: sorrend (animációhoz)
 *    ├─ Countdown container (ha shouldShowCountdown)
 *    │  └─ CountdownDisplay komponens
 *    │     ├─ countdown: 3 → 2 → 1 → 0
 *    │     ├─ showMessage: false → true (countdown után)
 *    │     └─ message: eredmény üzenet (tie/impostor/crew)
 *    └─ Gomb (Button)
 *       ├─ Label: gameOver ? "Back to Home" : "Continue"
 *       ├─ opacity: showResultMessage ? 1 : 0 (fade-in)
 *       └─ pointerEvents: showResultMessage ? auto : none
 *
 * STATE MANAGEMENT:
 * =================
 * - countdown: Local state (useState + useEffect) - visszaszámláló
 * - showResultMessage: Local state (useState) - üzenet megjelenítés
 * - result: Props (parent VotingDialogs-ból)
 * - Összes többi: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * useVotingFlow hook → ImpostorGameRoundPlayersList → VotingDialogs → VotingResultDialog
 *
 * @component
 */

import React, { useEffect, useState } from 'react'

import { Box, Typography, List } from '@mui/material'
import { useTranslation } from 'react-i18next'

import CountdownDisplay from 'src/components/CountdownDisplay'
import Dialog from 'src/components/Dialog'
import VoteListItem from 'src/components/VoteListItem'
import Button from 'src/ui/Button/Button'

import { CountdownContainer } from './VotingResultDialog.styles'

export default function VotingResultDialog({ open, onClose, result }) {
  const { t } = useTranslation()
  const [countdown, setCountdown] = useState(1)
  const [showResultMessage, setShowResultMessage] = useState(false)

  const gameOver = Boolean(result?.gameOver)
  const hasElimination = Boolean(result?.eliminatedPlayerName)
  const isTie = Boolean(result?.isTie)
  const shouldShowCountdown = gameOver || hasElimination || isTie

  useEffect(() => {
    setShowResultMessage(false)
    setCountdown(3)

    if (!open || !shouldShowCountdown) return

    const countdownInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval)
          setTimeout(() => setShowResultMessage(true), 1000)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(countdownInterval)
  }, [open, shouldShowCountdown, result])

  if (!result) return null

  const { eliminatedPlayerName, wasImpostor, voteCounts = [] } = result
  const sortedVoteCounts = [...voteCounts].sort((a, b) => b.votes - a.votes)

  const getResultMessage = () => {
    if (isTie) return t('votingTie')
    return wasImpostor
      ? t('impostorEliminated', { name: eliminatedPlayerName })
      : t('crewMemberEliminated', { name: eliminatedPlayerName })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeOnBackdropClick={false}
      disableEscapeKeyDown
      labelledBy="voting-result-title"
      describedBy="voting-result-desc"
    >
      <Box sx={{ minWidth: 320, maxWidth: 400 }}>
        <Typography
          id="voting-result-title"
          variant="h2"
          align="center"
          sx={{ mb: 3, fontWeight: 600 }}
        >
          {t('votingResults')}
        </Typography>

        <List sx={{ mb: 2 }}>
          {sortedVoteCounts.map((voteCount, index) => (
            <VoteListItem
              key={voteCount.playerId}
              voteCount={voteCount}
              index={index}
              isLast={index === sortedVoteCounts.length - 1}
            />
          ))}
        </List>

        {shouldShowCountdown && (
          <CountdownContainer>
            <CountdownDisplay
              countdown={countdown}
              showMessage={showResultMessage}
              message={getResultMessage()}
            />
          </CountdownContainer>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Button
            onClick={onClose}
            sx={{
              opacity: showResultMessage ? 1 : 0,
              pointerEvents: showResultMessage ? 'auto' : 'none',
              transition: 'opacity 0.3s ease',
            }}
          >
            {gameOver ? t('backToHome') : t('continue')}
          </Button>
        </Box>
      </Box>
    </Dialog>
  )
}
