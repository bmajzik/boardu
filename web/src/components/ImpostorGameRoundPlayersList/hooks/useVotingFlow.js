import { useEffect } from 'react'

import { useQuery, useSubscription } from '@redwoodjs/web'

import { VOTING_STATUS_QUERY, VOTING_STATUS_SUBSCRIPTION } from 'src/graphql'

/**
 * USE VOTING FLOW HOOK - SZAVAZÁSI FOLYAMAT REAL-TIME KEZELÉSE
 * ==============================================================
 *
 * Ez a hook a SZAVAZÁSI FLOW REAL-TIME FRISSÍTÉSEIT kezeli:
 * - Hibrid mód: WebSocket subscription + Polling fallback
 * - Szavazati számlálók szinkronizálása (real-time)
 * - Eredmény megjelenítése subscription/polling-ből
 * - Győztes snackbar megjelenítése (5 másodperc timeout)
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Hibrid real-time: WebSocket subscription (50-100ms) + Polling fallback (1000ms)
 * 2. Szavazati számlálók frissítése (voteCounts Map)
 * 3. hasSubmittedVote szinkronizálás szerverrel
 * 4. Eredmény megjelenítése (votingResult dialógus)
 * 5. Duplikált eredmények megelőzése (seenResultIds)
 * 6. Győztes snackbar megjelenítése (5 másodperc delay)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameRoundPlayersList használja (szavazási képernyő real-time frissítéséhez)
 * - useVotingMutations használja (refetchVotingStatus)
 *
 * PARAMÉTEREK:
 * ============
 * @param {string} sessionId - Session azonosító
 * @param {string} currentRoundId - Aktuális kör azonosítója
 * @param {number} currentRoundIndex - Aktuális kör indexe
 * @param {string} playerId - Játékos azonosítója
 * @param {object} votingState - Voting state object a useVotingState hook-ból
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   votingStatus: object - Szavazási státusz (subscription vagy polling-ból)
 *   refetchVotingStatus: function - Manuális refetch függvény
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount) - HIBRID MÓD
 * --------------------------------------------------
 * 1. ImpostorGameRoundPlayersList rendereli ezt a hook-ot
 *    - sessionId, currentRoundId, currentRoundIndex, playerId, votingState prop-okkal
 * 2. ENABLE_REALTIME flag ellenőrzése (true - hibrid mód)
 * 3. WebSocket subscription indítása (VOTING_STATUS_SUBSCRIPTION):
 *    Variables: { sessionId, roundId: currentRoundId }
 *    Skip: !ENABLE_REALTIME || !currentRoundId || !sessionId
 *    Seb: 50-100ms latency (valós idejű)
 * 4. Polling query indítása (VOTING_STATUS_QUERY):
 *    Variables: { sessionId, roundId: currentRoundId, playerId }
 *    Skip: !currentRoundId || !sessionId || !playerId
 *    pollInterval: 1000ms (1 másodperc)
 *    fetchPolicy: 'network-only' (mindig friss adat)
 * 5. votingStatus inicializálása:
 *    - Ha subscription elérhető → subscriptionData.votingStatusChanged
 *    - Különben → votingStatusData.getVotingStatus (polling fallback)
 *
 * FLOW 2: REAL-TIME FRISSÍTÉS - SUBSCRIPTION (50-100ms latency)
 * ---------------------------------------------------------------
 * 1. User szavaz (másik játékos vagy aktuális játékos)
 *    → submitVote mutation
 * 2. Server push event (WebSocket):
 *    - votingStatusChanged subscription aktiválódik
 *    - subscriptionData frissül: { votingStatusChanged: { currentVotes: [...], votingComplete: false } }
 * 3. votingStatus frissül (subscription prioritás):
 *    - votingStatus = subscriptionData.votingStatusChanged
 * 4. useEffect fut (votingStatus dependency):
 *    → Szavazati számlálók frissítése (FLOW 4)
 * 5. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard badge frissül (50-100ms latency!)
 *    - VotingControls hasVoted frissül
 *
 * FLOW 3: POLLING FALLBACK (1000ms latency)
 * -------------------------------------------
 * 1. Ha subscription NEM elérhető (dev mód, network hiba, stb.)
 *    VAGY ha subscription nem ad adatot
 * 2. Polling query fut automatikusan (1000ms interval):
 *    - VOTING_STATUS_QUERY újrafut
 *    - votingStatusData frissül
 * 3. votingStatus frissül (polling fallback):
 *    - votingStatus = votingStatusData.getVotingStatus
 * 4. useEffect fut (votingStatus dependency):
 *    → Szavazati számlálók frissítése (FLOW 4)
 * 5. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard badge frissül (1000ms latency)
 *
 * FLOW 4: SZAVAZATI SZÁMLÁLÓK FRISSÍTÉSE (useEffect #1)
 * -------------------------------------------------------
 * 1. votingStatus frissül (subscription vagy polling-ból)
 *    - votingStatus.currentVotes = [
 *        { playerId: 'p1', votes: 2 },
 *        { playerId: 'p2', votes: 1 }
 *      ]
 *    - votingStatus.hasVoted = true
 * 2. useEffect fut (dependency: [votingStatus, currentRoundId, playerId, setVoteCounts, setHasSubmittedVote]):
 *    a) currentVotes konverzió Map-re:
 *       newCounts = new Map()
 *       newCounts.set('p1', 2)
 *       newCounts.set('p2', 1)
 *    b) setVoteCounts(newCounts) - voting state frissítés
 *    c) setHasSubmittedVote(votingStatus.hasVoted) - szinkronizálás szerverrel
 * 3. votingState frissül (useVotingState hook):
 *    - voteCounts = Map { 'p1' => 2, 'p2' => 1 }
 *    - hasSubmittedVote = true
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard badge frissül
 *    - VotingControls "Submitted" checkmark megjelenik
 *
 * FLOW 5: EREDMÉNY MEGJELENÍTÉSE (useEffect #2)
 * -----------------------------------------------
 * 1. Mindenki szavazott → processVotes mutation (backend)
 *    → votingStatus.voteResult frissül (subscription vagy polling)
 * 2. useEffect fut (dependency: [votingStatus, showVotingResult, currentRoundId, currentRoundIndex, seenResultIds, ...]):
 *    a) Ellenőrzések:
 *       - votingStatus létezik? ✓
 *       - votingStatus.roundId === currentRoundId? ✓ (ne mutasson régi kör eredményt)
 *       - votingStatus.voteResult létezik? ✓
 *       - showVotingResult === false? ✓ (ne duplikáljon)
 *    b) Stabil eredmény ID generálása:
 *       - Ha döntetlen: `${currentRoundIndex}-${currentRoundId}-tie`
 *       - Ha eliminálva: `${currentRoundIndex}-${currentRoundId}-eliminated-${eliminatedPlayerId}`
 *    c) seenResultIds ellenőrzés:
 *       - Ha már látott eredmény → return (ne duplikáljon)
 *    d) State frissítés (useVotingState hook):
 *       - setVotingResult(votingStatus.voteResult)
 *       - setResultRoundId(currentRoundId)
 *       - setShowVotingResult(true)
 *       - setSeenResultIds([...prev, resultId])
 * 3. votingState frissül:
 *    - votingResult = { eliminatedPlayerName: 'Alice', wasImpostor: false, ... }
 *    - showVotingResult = true
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - VotingResultDialog megjelenik
 *
 * FLOW 6: GYŐZTES SNACKBAR MEGJELENÍTÉSE (useEffect #3)
 * -------------------------------------------------------
 * 1. votingResult frissül (game over):
 *    - votingResult.gameOver = true
 *    - votingResult.winner = 'CREW'
 * 2. useEffect fut (dependency: [votingResult, showVotingResult, setWinner, setShowWinnerSnackbar]):
 *    a) Ellenőrzések:
 *       - votingResult.gameOver === true? ✓
 *       - votingResult.winner létezik? ✓
 *       - showVotingResult === true? ✓ (eredmény dialógus megjelent)
 *    b) setTimeout 5000ms (5 másodperc):
 *       - setWinner(votingResult.winner)
 *       - setShowWinnerSnackbar(true)
 *    c) Cleanup: clearTimeout (unmount-kor)
 * 3. 5 másodperc múlva votingState frissül:
 *    - winner = 'CREW'
 *    - showWinnerSnackbar = true
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Winner snackbar megjelenik (fade-in)
 *
 * FLOW 7: DÖNTETLEN - SZAVAZATOK TÖRLÉSE
 * ----------------------------------------
 * 1. Döntetlen történt (backend logic):
 *    - votingResult.isTie = true
 *    - Szavazatok törlődnek (backend)
 * 2. Polling/subscription detektálja:
 *    - votingStatus.currentVotes = []
 *    - votingStatus.hasVoted = false
 * 3. useEffect fut (FLOW 4):
 *    - setVoteCounts(new Map()) - üres Map
 *    - setHasSubmittedVote(false) - szinkronizálás szerverrel
 * 4. votingState frissül:
 *    - voteCounts = Map {} (üres)
 *    - hasSubmittedVote = false
 * 5. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard badge eltűnik
 *    - VotingControls "Submit Vote" gomb újra enabled
 *    - Újra lehet szavazni!
 *
 * HIBRID MÓD LOGIKA:
 * ===================
 * votingStatus = ENABLE_REALTIME && subscriptionData?.votingStatusChanged
 *   ? subscriptionData.votingStatusChanged (prioritás - real-time)
 *   : votingStatusData?.getVotingStatus (fallback - polling)
 *
 * Miért hibrid?
 * - Subscription: Gyors (50-100ms latency), de nem működik mindig (dev mód, network)
 * - Polling: Lassabb (1000ms latency), de megbízható (mindig működik)
 * - Együtt: Legjobb user experience (gyors + megbízható)
 *
 * ENABLE_REALTIME FLAG:
 * =====================
 * - const ENABLE_REALTIME = true (prod és dev is)
 * - Ha false → CSAK polling (nincs subscription)
 * - Ha true → Hibrid mód (subscription + polling)
 *
 * SKIP LOGIKA:
 * ============
 * Subscription:
 * - skip: !ENABLE_REALTIME || !currentRoundId || !sessionId
 *
 * Polling query:
 * - skip: !currentRoundId || !sessionId || !playerId
 *
 * Miért? Felesleges query/subscription futtatás elkerülése (nincs még kör).
 *
 * DUPLIKÁLT EREDMÉNYEK MEGELŐZÉSE:
 * =================================
 * Probléma: Subscription és polling EGYIDŐBEN futnak → duplikált eredmények
 * Megoldás:
 * 1. Stabil eredmény ID generálása (NEM timestamp alapon!)
 * 2. seenResultIds array ellenőrzés
 * 3. Ha már látott → ne mutasd újra
 *
 * REFETCH HASZNÁLAT:
 * ==================
 * - refetchVotingStatus: Manuális refetch függvény
 * - Használat: useVotingMutations (mutation után frissítés)
 * - Példa: submitVote onCompleted → refetchVotingStatus()
 *
 * @hook
 */

// Feature flag: Real-time subscriptions engedélyezése (hibrid mód)
const ENABLE_REALTIME = true

export function useVotingFlow(
  sessionId,
  currentRoundId,
  currentRoundIndex,
  playerId,
  votingState
) {
  const {
    setVoteCounts,
    setHasSubmittedVote,
    showVotingResult,
    votingResult,
    setVotingResult,
    setResultRoundId,
    setShowVotingResult,
    seenResultIds,
    setSeenResultIds,
    setWinner,
    setShowWinnerSnackbar,
  } = votingState

  // ============================================
  // HIBRID MÓD: SUBSCRIPTION + POLLING
  // ============================================

  // WebSocket subscription (real-time, 50-100ms latency)
  const { data: subscriptionData } = useSubscription(
    VOTING_STATUS_SUBSCRIPTION,
    {
      variables: {
        sessionId: sessionId || '',
        roundId: currentRoundId || '',
      },
      skip: !ENABLE_REALTIME || !currentRoundId || !sessionId,
    }
  )

  // Polling fallback (lassabb, 1000ms interval, de megbízható)
  const { data: votingStatusData, refetch: refetchVotingStatus } = useQuery(
    VOTING_STATUS_QUERY,
    {
      variables: {
        sessionId,
        roundId: currentRoundId || '',
        playerId: playerId || '',
      },
      skip: !currentRoundId || !sessionId || !playerId,
      pollInterval: 1000, // Mindig gyors, a subscription extra sebességet ad felül
      fetchPolicy: 'network-only',
    }
  )

  // Subscription adat használata ha elérhető (real-time), különben polling (fallback)
  const votingStatus =
    ENABLE_REALTIME && subscriptionData?.votingStatusChanged
      ? subscriptionData.votingStatusChanged
      : votingStatusData?.getVotingStatus

  // ============================================
  // SZAVAZATI SZÁMLÁLÓK FRISSÍTÉSE
  // ============================================

  useEffect(() => {
    if (votingStatus?.currentVotes && votingStatus.roundId === currentRoundId) {
      const newCounts = new Map()
      votingStatus.currentVotes.forEach((vote) => {
        newCounts.set(vote.playerId, vote.votes)
      })
      setVoteCounts(newCounts)

      // Szinkronizáljuk a hasSubmittedVote-ot a szerver állapottal
      // Ez fontos döntetlen szituációkban, amikor a szavazatok törlődnek
      setHasSubmittedVote(votingStatus.hasVoted)
    }
  }, [
    votingStatus,
    currentRoundId,
    playerId,
    setVoteCounts,
    setHasSubmittedVote,
  ])

  // ============================================
  // EREDMÉNY MEGJELENÍTÉSE POLLING/SUBSCRIPTION-BŐL
  // ============================================

  useEffect(() => {
    if (!votingStatus) return
    if (votingStatus.roundId !== currentRoundId) return

    if (votingStatus.voteResult && !showVotingResult) {
      // Stabil eredmény ID generálása
      const resultId = votingStatus.voteResult.isTie
        ? `${currentRoundIndex}-${currentRoundId}-tie`
        : `${currentRoundIndex}-${currentRoundId}-eliminated-${votingStatus.voteResult.eliminatedPlayerId}`

      // Ha már láttuk ezt az eredményt, ne mutassuk újra
      if (seenResultIds.includes(resultId)) {
        return
      }

      setVotingResult(votingStatus.voteResult)
      setResultRoundId(currentRoundId)
      setShowVotingResult(true)
      setSeenResultIds((prev) => [...prev, resultId])
    }
  }, [
    votingStatus,
    showVotingResult,
    currentRoundId,
    currentRoundIndex,
    seenResultIds,
    setVotingResult,
    setResultRoundId,
    setShowVotingResult,
    setSeenResultIds,
  ])

  // ============================================
  // GYŐZTES SNACKBAR MEGJELENÍTÉSE
  // ============================================

  useEffect(() => {
    if (votingResult?.gameOver && votingResult?.winner && showVotingResult) {
      // 5 másodperc után megjelenik a győztes snackbar
      const timer = setTimeout(() => {
        setWinner(votingResult.winner)
        setShowWinnerSnackbar(true)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [votingResult, showVotingResult, setWinner, setShowWinnerSnackbar])

  // ============================================
  // RETURN
  // ============================================

  return {
    votingStatus,
    refetchVotingStatus,
  }
}
