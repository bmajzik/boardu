import { useEffect } from 'react'

import { useMutation } from '@redwoodjs/web'

import {
  SUBMIT_VOTE_MUTATION,
  PROCESS_VOTES_MUTATION,
  ACKNOWLEDGE_VOTE_RESULT_MUTATION,
} from 'src/graphql'

/**
 * USE VOTING MUTATIONS HOOK - SZAVAZÁSI MUTÁCIÓK KEZELÉSE
 * =========================================================
 *
 * Ez a hook az ÖSSZES SZAVAZÁSI MUTÁCIÓT ÉS AZOK SIDE EFFECT-JEIT kezeli:
 * - Szavazat leadása (submitVote)
 * - Eredmény visszaigazolása (acknowledgeVoteResult)
 * - Szavazatok feldolgozása (processVotes)
 * - Auto-process: Amikor mindenki szavazott (idempotens backend)
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. submitVote mutation (szavazat leadása)
 * 2. acknowledgeVoteResult mutation (eredmény látva confirmation)
 * 3. processVotes mutation (szavazatok feldolgozása, eredmény számítás)
 * 4. Auto-process logic (useEffect - mindenki szavazott → automatic processVotes)
 * 5. State frissítés (hasSubmittedVote, votingResult)
 * 6. Refetch voting status (mutation után)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameRoundPlayersList használja (szavazási műveletek végrehajtásához)
 * - VotingControls használja (submitVote)
 * - VotingDialogs használja (acknowledgeVoteResult)
 *
 * PARAMÉTEREK:
 * ============
 * @param {string} sessionId - Session azonosító
 * @param {string} currentRoundId - Aktuális kör azonosítója
 * @param {number} currentRoundIndex - Aktuális kör indexe
 * @param {string} playerId - Játékos azonosítója
 * @param {string} playerToken - Játékos token (auth)
 * @param {object} votingState - Voting state object a useVotingState hook-ból
 * @param {object} votingStatus - Voting status a useVotingFlow hook-ból
 * @param {Function} refetchVotingStatus - Voting status refetch függvény
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   submitVote: function - Szavazat leadása mutation
 *   votingLoading: boolean - submitVote loading state
 *   acknowledgeVoteResult: function - Eredmény visszaigazolása mutation
 *   processVotes: function - Szavazatok feldolgozása mutation
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: SZAVAZAT LEADÁSA (submitVote mutation)
 * ------------------------------------------------
 * 1. User megnyomja a "Submit Vote" gombot (VotingControls)
 *    → onClick → submitVote({ variables: { sessionId, roundId, playerId, votedForId, token } })
 * 2. submitVote mutation fut:
 *    - Mutation: SUBMIT_VOTE_MUTATION
 *    - Variables: { sessionId, roundId: currentRoundId, playerId, votedForId: selectedPlayerId, token: playerToken }
 *    - Loading: votingLoading = true (gomb disabled lesz)
 * 3. Server válasz (siker):
 *    - Vote mentve (backend database)
 *    - votingStatus frissül (subscription/polling detektálja)
 * 4. onCompleted callback:
 *    a) setHasSubmittedVote(true) - voting state frissítés
 *    b) refetchVotingStatus() - manuális refetch (gyors feedback)
 * 5. State frissül:
 *    - hasSubmittedVote = true
 *    - votingLoading = false
 * 6. ImpostorGameRoundPlayersList re-render:
 *    - VotingControls "Submitted" checkmark megjelenik
 *    - "Submit Vote" gomb disabled lesz
 *
 * FLOW 2: HIBA KEZELÉS (submitVote onError)
 * -------------------------------------------
 * 1. submitVote mutation hiba (pl. network error, auth error)
 * 2. onError callback:
 *    - console.error('Vote submission error:', error)
 * 3. State frissül:
 *    - votingLoading = false
 *    - hasSubmittedVote marad false (nem lett leadva)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - "Submit Vote" gomb újra enabled (lehet újra próbálni)
 *
 * FLOW 3: AUTO-PROCESS LOGIC (useEffect) - MINDENKI SZAVAZOTT
 * --------------------------------------------------------------
 * 1. Mindenki leadta a szavazatát
 *    → votingStatus.votingComplete = true (useVotingFlow polling/subscription)
 * 2. useEffect fut (dependency: [votingStatus, currentRoundId, hasProcessedVotes, sessionId, playerId, playerToken, processVotes, hasSubmittedVote, setHasProcessedVotes]):
 *    a) Ellenőrzések:
 *       - votingStatus létezik? ✓
 *       - currentRoundId létezik? ✓
 *       - hasProcessedVotes === false? ✓ (ne fusson többször)
 *       - votingStatus.roundId === currentRoundId? ✓ (ne dolgozzon fel régi kör szavazatokat)
 *       - votingStatus.votingComplete === true? ✓ (mindenki szavazott)
 *       - hasSubmittedVote === true? ✓ (én is szavaztam)
 *    b) State frissítés:
 *       - setHasProcessedVotes(true) - ne fusson újra
 *    c) processVotes mutation hívása:
 *       - Variables: { sessionId, roundId: currentRoundId, playerId, token: playerToken }
 * 3. FONTOS: MINDEN játékos futtatja ezt a mutation-t!
 *    - Backend IDEMPOTENS: Csak egyszer dolgozza fel a szavazatokat
 *    - Miért? Biztosítja, hogy MINDEN játékos azonnal megkapja az eredményt
 *
 * FLOW 4: SZAVAZATOK FELDOLGOZÁSA (processVotes mutation)
 * ---------------------------------------------------------
 * 1. processVotes mutation fut (auto-process vagy manuális)
 * 2. Server válasz (siker):
 *    - Szavazatok feldolgozása (backend logic):
 *      a) Szavazatok összeszámlálása
 *      b) Legtöbb szavazatot kapott játékos meghatározása
 *      c) Döntetlen ellenőrzés (több játékos egyforma szavazattal)
 *      d) Elimináció vagy döntetlen
 *      e) Game over ellenőrzés (crew/impostor nyert)
 *    - Visszatér: { success, eliminatedPlayerId, eliminatedPlayerName, wasImpostor, isTie, gameOver, winner, voteCounts }
 * 3. onCompleted callback:
 *    a) Ellenőrzések:
 *       - success === true? ✓
 *       - eliminatedPlayerId létezik VAGY voteCounts nem üres? ✓
 *    b) Stabil eredmény ID generálása:
 *       - Ha döntetlen: `${currentRoundIndex}-${currentRoundId}-tie`
 *       - Ha eliminálva: `${currentRoundIndex}-${currentRoundId}-eliminated-${eliminatedPlayerId}`
 *    c) State frissítés (useVotingState hook):
 *       - setVotingResult(data.processVoteResults)
 *       - setResultRoundId(currentRoundId)
 *       - setShowVotingResult(true)
 *       - setSeenResultIds([...prev, resultId])
 *    d) refetchVotingStatus() - frissítés
 * 4. votingState frissül:
 *    - votingResult = { eliminatedPlayerName, wasImpostor, isTie, gameOver, winner, voteCounts }
 *    - showVotingResult = true
 * 5. ImpostorGameRoundPlayersList re-render:
 *    - VotingResultDialog megjelenik (eredmény megjelenítése)
 *
 * FLOW 5: PROCESSV OTES HIBA (onError)
 * --------------------------------------
 * 1. processVotes mutation hiba (pl. már feldolgozva, auth hiba)
 * 2. onError callback:
 *    - Nincs console.error (silent error - idempotens backend miatt normális)
 *    - refetchVotingStatus() - refetch polling-ból kapja meg az eredményt
 * 3. ImpostorGameRoundPlayersList re-render:
 *    - Polling/subscription detektálja az eredményt (useVotingFlow)
 *    - VotingResultDialog megjelenik (indirect flow)
 *
 * FLOW 6: EREDMÉNY VISSZAIGAZOLÁSA (acknowledgeVoteResult mutation)
 * -------------------------------------------------------------------
 * 1. User bezárja az eredmény dialógust (VotingDialogs → "Continue" vagy "Back to Home")
 *    → onClick → acknowledgeVoteResult({ variables: { sessionId, roundId, playerId, token } })
 * 2. acknowledgeVoteResult mutation fut:
 *    - Mutation: ACKNOWLEDGE_VOTE_RESULT_MUTATION
 *    - Variables: { sessionId, roundId: resultRoundId, playerId, token: playerToken }
 * 3. Server válasz (siker):
 *    - Játékos megjelölve: "látta az eredményt"
 *    - Ha MINDENKI látta + döntetlen → szavazatok törlése (votesCleared = true)
 * 4. onCompleted callback:
 *    a) Ellenőrzés:
 *       - data.acknowledgeVoteResult.votesCleared === true? ✓ (döntetlen + mindenki látta)
 *    b) refetchVotingStatus() - szavazatok törlődtek, frissítjük
 * 5. votingStatus frissül (polling/subscription):
 *    - currentVotes = [] (üres)
 *    - hasVoted = false
 * 6. ImpostorGameRoundPlayersList re-render:
 *    - useVotingFlow FLOW 7 fut (döntetlen szavazatok törlése)
 *    - Újra lehet szavazni!
 *
 * FLOW 7: ACKNOWLEDGE HIBA (onError)
 * ------------------------------------
 * 1. acknowledgeVoteResult mutation hiba
 * 2. onError callback:
 *    - console.error('[AcknowledgeVoteResult] Error:', error)
 * 3. Nincs State frissítés (hiba volt)
 * 4. User újra próbálhatja (dialógus bezárása → újra megnyitása → acknowledge)
 *
 * AUTO-PROCESS IDEMPOTENCIA:
 * ==========================
 * Probléma: Minden játékos futtatja a processVotes mutation-t
 * Megoldás:
 * 1. Backend idempotens: Csak egyszer dolgozza fel a szavazatokat
 * 2. hasProcessedVotes state: Csak egyszer fusson le játékosonként
 * 3. votingComplete check: Csak akkor fut, ha mindenki szavazott
 *
 * Miért futtatja minden játékos?
 * - Biztosítja, hogy MINDEN játékos azonnal megkapja az eredményt
 * - Ha csak egy játékos futtatná, késleltetés lenne a többieknél (polling latency)
 * - Subscription nem mindig működik (dev mód, network), ezért kell minden játékosnak
 *
 * STABIL EREDMÉNY ID GENERÁLÁSA:
 * ===============================
 * - NEM timestamp alapú! (duplikált eredmények elkerülése)
 * - Formátum: `${currentRoundIndex}-${currentRoundId}-{type}-{eliminatedPlayerId}`
 * - Példa: "1-round123-eliminated-player456"
 * - Példa (döntetlen): "1-round123-tie"
 *
 * MUTATION LOADING STATE:
 * =======================
 * - submitVote loading → votingLoading
 *   Használat: VotingControls "Submit Vote" gomb disabled
 * - acknowledgeVoteResult loading → nincs exposed (gyors mutation, nem kell UI feedback)
 * - processVotes loading → nincs exposed (auto-process, nem user-initiated)
 *
 * @hook
 */

export function useVotingMutations(
  sessionId,
  currentRoundId,
  currentRoundIndex,
  playerId,
  playerToken,
  votingState,
  votingStatus,
  refetchVotingStatus
) {
  const {
    hasSubmittedVote,
    setHasSubmittedVote,
    hasProcessedVotes,
    setHasProcessedVotes,
    setVotingResult,
    setResultRoundId,
    setShowVotingResult,
    setSeenResultIds,
  } = votingState

  // ============================================
  // SZAVAZAT LEADÁSA
  // ============================================

  const [submitVote, { loading: votingLoading }] = useMutation(
    SUBMIT_VOTE_MUTATION,
    {
      onCompleted: () => {
        setHasSubmittedVote(true)
        refetchVotingStatus()
      },
      onError: (error) => {
        console.error('Vote submission error:', error)
      },
    }
  )

  // ============================================
  // EREDMÉNY VISSZAIGAZOLÁSA (ACKNOWLEDGE)
  // ============================================

  const [acknowledgeVoteResult] = useMutation(
    ACKNOWLEDGE_VOTE_RESULT_MUTATION,
    {
      onCompleted: (data) => {
        if (data.acknowledgeVoteResult.votesCleared) {
          refetchVotingStatus()
        }
      },
      onError: (error) => {
        console.error('[AcknowledgeVoteResult] Error:', error)
      },
    }
  )

  // ============================================
  // SZAVAZATOK FELDOLGOZÁSA
  // ============================================

  const [processVotes] = useMutation(PROCESS_VOTES_MUTATION, {
    onCompleted: (data) => {
      // Ha nincs eliminált játékos és üres a voteCounts, akkor már feldolgozva
      // Ne mutassuk a dialógust, csak refetch-eljük az eredményt
      if (
        data.processVoteResults.success &&
        !data.processVoteResults.eliminatedPlayerId &&
        (!data.processVoteResults.voteCounts ||
          data.processVoteResults.voteCounts.length === 0)
      ) {
        refetchVotingStatus()
        return
      }

      if (data.processVoteResults.success) {
        // Stabil eredmény ID generálása (NEM timestamp alapon!)
        const resultId = data.processVoteResults.isTie
          ? `${currentRoundIndex}-${currentRoundId}-tie`
          : `${currentRoundIndex}-${currentRoundId}-eliminated-${data.processVoteResults.eliminatedPlayerId}`

        setVotingResult(data.processVoteResults)
        setResultRoundId(currentRoundId) // Mentjük az acknowledge-hez
        setShowVotingResult(true)
        setSeenResultIds((prev) => [...prev, resultId])
        refetchVotingStatus()
      }
    },
    onError: () => {
      // Hiba esetén is refetch-eljük az eredményt a polling-ból
      refetchVotingStatus()
    },
  })

  // ============================================
  // AUTO-PROCESS: Amikor mindenki szavazott
  // ============================================

  useEffect(() => {
    if (!votingStatus || !currentRoundId || hasProcessedVotes) return
    if (votingStatus.roundId !== currentRoundId) return

    // MINDEN játékos próbálja feldolgozni amikor a szavazás befejeződött
    // A backend biztosítja, hogy csak egyszer fusson le (idempotens)
    // Ez garantálja, hogy MINDEN játékos megkapja az eredmény dialógust azonnal
    if (votingStatus.votingComplete && hasSubmittedVote) {
      setHasProcessedVotes(true)
      processVotes({
        variables: {
          sessionId,
          roundId: currentRoundId,
          playerId,
          token: playerToken,
        },
      })
    }
  }, [
    votingStatus,
    currentRoundId,
    hasProcessedVotes,
    sessionId,
    playerId,
    playerToken,
    processVotes,
    hasSubmittedVote,
    setHasProcessedVotes,
  ])

  // ============================================
  // RETURN
  // ============================================

  return {
    submitVote,
    votingLoading,
    acknowledgeVoteResult,
    processVotes,
  }
}
