import { useMemo } from 'react'

import { useQuery } from '@redwoodjs/web'

import {
  IMPOSTOR_SESSION_STATUS_QUERY,
  IMPOSTOR_SESSION_PLAYERS_QUERY,
  GET_CURRENT_ROUND_QUERY,
  VOTING_STATUS_QUERY,
} from 'src/graphql'

/**
 * USE GAME STATUS HOOK - JÁTÉK ÁLLAPOT KEZELÉSE
 * ===============================================
 *
 * Ez a hook a JÁTÉK ÁLLAPOTÁNAK LEKÉRDEZÉSÉT ÉS SZÁMÍTOTT ÉRTÉKEIT kezeli.
 * Összefogja egy helyre az összes GraphQL query-t és computed value-t.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Session státusz lekérdezése (ACTIVE, FINISHED, stb.)
 * 2. Játékosok listájának lekérdezése (polling 1500ms)
 * 3. Aktuális kör lekérdezése (polling 1500ms)
 * 4. Szavazási státusz lekérdezése (polling 1500ms)
 * 5. Győztes meghatározása (computed)
 * 6. "Round End" gomb disabled állapotának számítása (computed)
 * 7. "Impostor Left" banner megjelenítési logika (computed)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameInGame használja (játék állapot megjelenítéséhez)
 * - ButtonBar használja (Round End gomb disabled állapotához)
 * - Winner snackbar használja (győztes megjelenítéséhez)
 *
 * PARAMÉTEREK:
 * ============
 * @param {string} sessionId - A session azonosítója
 * @param {string} playerId - A jelenlegi játékos azonosítója
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {Object} {
 *   sessionStatus: string - A session aktuális státusza (ACTIVE/FINISHED)
 *   winner: string|null - A győztes csapat (CREW / IMPOSTOR / null)
 *   players: Array - A játékosok listája
 *   currentRound: object - Az aktuális aktív kör
 *   currentRoundId: string - Az aktuális kör ID-ja
 *   votingStatus: object - A szavazás állapota
 *   impostorLeftBanner: boolean - Megjelenik-e az "impostor left" banner
 *   shouldDisableRoundEnd: boolean - Le van-e tiltva a "Round End" gomb
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. ImpostorGameInGame rendereli ezt a hook-ot
 *    - sessionId, playerId prop-okkal
 * 2. GraphQL query-k indítása (4 query párhuzamosan):
 *    a) IMPOSTOR_SESSION_STATUS_QUERY:
 *       Variables: { sessionId }
 *       Polling: 1500ms
 *       Visszatér: { status, winner }
 *    b) IMPOSTOR_SESSION_PLAYERS_QUERY:
 *       Variables: { sessionId }
 *       Polling: 1500ms
 *       Visszatér: { sessionPlayers: [player1, player2, ...] }
 *    c) GET_CURRENT_ROUND_QUERY:
 *       Variables: { sessionId }
 *       Polling: 1500ms
 *       Visszatér: { sessionById: { rounds: [...] } }
 *    d) VOTING_STATUS_QUERY:
 *       Variables: { sessionId, roundId, playerId }
 *       Polling: 1500ms
 *       Skip: !currentRoundId (nincs még kör)
 *       Visszatér: { getVotingStatus: { votingComplete, ... } }
 * 3. Computed values inicializálása:
 *    - sessionStatus = ''
 *    - winner = null
 *    - players = []
 *    - currentRound = undefined
 *    - currentRoundId = undefined
 *    - votingStatus = undefined
 *    - impostorLeftBanner = false
 *    - shouldDisableRoundEnd = true
 *
 * FLOW 2: QUERY SIKER - JÁTÉK ÁLLAPOT FRISSÜL
 * ---------------------------------------------
 * 1. Session status query siker:
 *    Server válasz: { sessionById: { status: 'ACTIVE', winner: null } }
 *    - sessionStatus = 'ACTIVE'
 *    - winner = null
 * 2. Players query siker:
 *    Server válasz: { sessionPlayers: [
 *      { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
 *      { id: 'p2', name: 'Bob', playerStatus: 'VOTING' }
 *    ]}
 *    - players = [...] (useMemo optimalizáció)
 * 3. Current round query siker:
 *    Server válasz: { sessionById: { rounds: [
 *      { id: 'r1', status: 'ENDED' },
 *      { id: 'r2', status: 'ACTIVE' }
 *    ]}}
 *    - currentRound = { id: 'r2', status: 'ACTIVE' } (legutóbbi ACTIVE/VOTING)
 *    - currentRoundId = 'r2'
 * 4. Voting status query siker (CSAK ha currentRoundId létezik):
 *    Server válasz: { getVotingStatus: { votingComplete: false, ... } }
 *    - votingStatus = { votingComplete: false, ... }
 * 5. Computed values frissülnek:
 *    - impostorLeftBanner = false (sessionStatus === 'ACTIVE')
 *    - shouldDisableRoundEnd = false (currentPlayer.playerStatus === 'IN_ROUND')
 * 6. ImpostorGameInGame re-render:
 *    - UI frissül az új állapottal
 *
 * FLOW 3: POLLING - KÖR INDÍTÁSA (round start)
 * ----------------------------------------------
 * 1. Host megnyomja a "Start Round" gombot
 *    → startRound mutation (ImpostorGameLobby)
 * 2. Server kör létrehozása:
 *    - rounds: [{ id: 'r1', status: 'ACTIVE' }]
 * 3. Polling (1500ms) detektálja a változást:
 *    - GET_CURRENT_ROUND_QUERY újrafut automatikusan
 * 4. currentRound frissül:
 *    - currentRound = { id: 'r1', status: 'ACTIVE' }
 *    - currentRoundId = 'r1'
 * 5. VOTING_STATUS_QUERY elindul (skip feltétel megszűnik):
 *    - Variables: { sessionId, roundId: 'r1', playerId }
 * 6. ImpostorGameInGame re-render:
 *    - Játék képernyő megjelenik (hasAssignment check)
 *
 * FLOW 4: POLLING - SZAVAZÁS KEZDÉSE (round end gomb)
 * -----------------------------------------------------
 * 1. User megnyomja a "Round End" gombot
 *    → handleRoundEnd (useGameRoundFlow)
 *    → submitVote mutation (useVotingMutations)
 * 2. Server játékos státusz frissítése:
 *    - player.playerStatus: 'IN_ROUND' → 'VOTING'
 * 3. Polling (1500ms) detektálja a változást:
 *    - IMPOSTOR_SESSION_PLAYERS_QUERY újrafut
 * 4. players frissül:
 *    - players = [{ id: 'p1', playerStatus: 'VOTING' }, ...]
 * 5. shouldDisableRoundEnd frissül (computed):
 *    - currentPlayer.playerStatus !== 'IN_ROUND' → true
 *    - "Round End" gomb disabled lesz
 * 6. ImpostorGameInGame re-render:
 *    - "Round End" gomb disabled (nem lehet újra szavazni)
 *
 * FLOW 5: POLLING - JÁTÉK VÉGE (game over)
 * ------------------------------------------
 * 1. Szavazás véget ér (impostor vagy crew nyert)
 *    → processVotes mutation (backend logic)
 * 2. Server session státusz frissítése:
 *    - status: 'ACTIVE' → 'FINISHED'
 *    - winner: null → 'CREW' (vagy 'IMPOSTOR')
 * 3. Polling (1500ms) detektálja a változást:
 *    - IMPOSTOR_SESSION_STATUS_QUERY újrafut
 * 4. sessionStatus és winner frissül:
 *    - sessionStatus = 'FINISHED'
 *    - winner = 'CREW'
 * 5. impostorLeftBanner frissül (computed):
 *    - sessionStatus === 'FINISHED' && winner === 'CREW' → true
 * 6. ImpostorGameInGame re-render:
 *    - "Impostor Left" banner megjelenik (ConfirmDialog)
 *    - "Back to Home" gomb
 *
 * COMPUTED VALUE LOGIKA:
 * =======================
 *
 * 1. impostorLeftBanner:
 *    - sessionStatus === 'FINISHED' && winner === 'CREW' → true
 *    - Jelentés: Impostor kilépett vagy eliminálva lett, CREW nyert
 *
 * 2. shouldDisableRoundEnd:
 *    a) currentPlayer nincs → true (gomb disabled)
 *    b) currentPlayer.playerStatus !== 'IN_ROUND' → true (már szavaz vagy eliminálva)
 *    c) Bármely játékos VOTING státuszban van ÉS votingComplete → true
 *       (eredményeket nézik, ne lehessen új kört indítani)
 *    d) Egyébként → false (gomb enabled, lehet szavazni)
 *
 * 3. currentRound (useMemo):
 *    - rounds.reverse().find(r => r.status === 'ACTIVE' || r.status === 'VOTING')
 *    - Legutóbbi ACTIVE vagy VOTING státuszú kört választja
 *    - Miért? Megakadályozza régi ENDED kör adatainak megjelenítését új kör indításakor
 *
 * POLLING LOGIKA:
 * ===============
 * - Intervallum: 1500ms (1.5 másodperc) - minden query-re
 * - Miért gyors? Gyors szinkronizálás minden játékos között
 * - fetchPolicy: 'cache-and-network' (azonnal mutatja a cache-t, majd frissít)
 * - fetchPolicy: 'network-only' (voting status - mindig friss adat kell)
 * - Auto cleanup: unmount-kor automatikusan leáll
 *
 * SKIP LOGIKA:
 * ============
 * - Session status, players, round query: skip: !sessionId
 * - Voting status query: skip: !currentRoundId || !sessionId || !playerId
 *   Miért? Csak akkor fut, ha van aktív kör (felesleges query futtatás elkerülése)
 *
 * useMemo OPTIMALIZÁCIÓ:
 * ======================
 * - players: Csak akkor frissül, ha playersData?.sessionPlayers változik
 *   Miért? Elkerüli felesleges re-render-eket child komponensekben
 * - currentRound: Csak akkor frissül, ha roundData változik
 *   Miért? Elkerüli felesleges re-render-eket voting flow-ban
 * - impostorLeftBanner: Csak akkor frissül, ha sessionStatus vagy winner változik
 *   Miért? Elkerüli felesleges dialógus re-render-eket
 * - shouldDisableRoundEnd: Csak akkor frissül, ha players, playerId, votingStatus változik
 *   Miért? Elkerüli felesleges ButtonBar re-render-eket
 *
 * @hook
 */
export const useGameStatus = (sessionId, playerId) => {
  // ============================================
  // GRAPHQL QUERY-K
  // ============================================

  /**
   * SESSION STÁTUSZ QUERY
   * Lekérdezi a session aktuális státuszát (ACTIVE, FINISHED, stb.) és a győztest
   */
  const { data: statusData } = useQuery(IMPOSTOR_SESSION_STATUS_QUERY, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 1500, // Gyors frissítés a játék állapotához
    fetchPolicy: 'cache-and-network',
  })

  /**
   * JÁTÉKOSOK QUERY
   * Lekérdezi az összes játékost és azok státuszát (IN_ROUND, VOTING, ELIMINATED)
   */
  const { data: playersData } = useQuery(IMPOSTOR_SESSION_PLAYERS_QUERY, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 1500, // Gyors frissítés a játékosok állapotához
    fetchPolicy: 'cache-and-network',
  })

  /**
   * AKTUÁLIS KÖR QUERY
   * Lekérdezi a körök listáját, ebből kiszámítjuk az aktuális aktív kört
   */
  const { data: roundData } = useQuery(GET_CURRENT_ROUND_QUERY, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 1500,
    fetchPolicy: 'cache-and-network',
  })

  // ============================================
  // COMPUTED VALUES - SESSION ÉS JÁTÉKOSOK
  // ============================================

  /**
   * Session státusza
   * Lehetséges értékek: 'ACTIVE', 'FINISHED', stb.
   */
  const sessionStatus = statusData?.sessionById?.status || ''

  /**
   * Győztes csapat
   * Lehetséges értékek: 'CREW', 'IMPOSTOR', null
   */
  const winner = statusData?.sessionById?.winner || null

  /**
   * Játékosok listája
   * Csak akkor frissül, ha a tényleges adatok változnak (memo optimalizáció)
   */
  const players = useMemo(
    () => playersData?.sessionPlayers || [],
    [playersData?.sessionPlayers]
  )

  // ============================================
  // COMPUTED VALUES - AKTUÁLIS KÖR
  // ============================================

  /**
   * Aktuális aktív kör
   *
   * A legutóbbi ACTIVE vagy VOTING státuszú kört választjuk ki.
   * Ez megakadályozza a régi ENDED kör adatainak megjelenítését új kör kezdésekor.
   */
  const currentRound = useMemo(() => {
    const rounds = roundData?.sessionById?.rounds || []
    const activeRound = rounds
      .slice()
      .reverse()
      .find((r) => r.status === 'ACTIVE' || r.status === 'VOTING')
    return activeRound
  }, [roundData])

  /**
   * Aktuális kör ID-ja
   */
  const currentRoundId = currentRound?.id

  // ============================================
  // SZAVAZÁSI STÁTUSZ QUERY
  // ============================================

  /**
   * VOTING STÁTUSZ QUERY
   * Lekérdezi a szavazás állapotát (votingComplete, stb.)
   * Csak akkor fut, ha van aktív kör
   */
  const { data: votingStatusData } = useQuery(VOTING_STATUS_QUERY, {
    variables: {
      sessionId,
      roundId: currentRoundId || '',
      playerId: playerId || '',
    },
    skip: !currentRoundId || !sessionId || !playerId,
    pollInterval: 1500,
    fetchPolicy: 'network-only',
  })

  /**
   * Szavazás állapota
   */
  const votingStatus = votingStatusData?.getVotingStatus

  // ============================================
  // COMPUTED VALUES - UI LOGIKA
  // ============================================

  /**
   * "Impostor Left" banner megjelenítése
   *
   * Akkor jelenik meg, ha:
   * - A játék véget ért (FINISHED státusz) ÉS
   * - A CREW nyert (impostor kilépett vagy eliminálva lett)
   */
  const impostorLeftBanner = useMemo(
    () => sessionStatus === 'FINISHED' && winner === 'CREW',
    [sessionStatus, winner]
  )

  /**
   * "Round End" gomb disabled állapot
   *
   * A gomb le van tiltva, ha:
   * 1. A jelenlegi játékos nincs IN_ROUND státuszban (pl. már szavazásban van)
   * 2. VAGY bármely játékos VOTING státuszban van ÉS a szavazás befejeződött
   *    (ez azt jelzi, hogy a játékosok épp az eredményeket nézik)
   *
   * A gomb engedélyezve van, ha:
   * - A jelenlegi játékos IN_ROUND státuszban van ÉS
   * - Vagy senki sem szavaz, VAGY a szavazás folyamatban van (de még nem fejeződött be)
   *
   * Ez lehetővé teszi, hogy több játékos egyszerre kezdhessen szavazni,
   * de megakadályozza, hogy új kör induljon, amíg mások az eredményeket nézik.
   */
  const shouldDisableRoundEnd = useMemo(() => {
    const currentPlayer = players.find((p) => p.id === playerId)
    if (!currentPlayer) return true

    // Ha a jelenlegi játékos nem IN_ROUND státuszban van, tiltsd le
    if (currentPlayer.playerStatus !== 'IN_ROUND') return true

    // Ha bármely játékos VOTING státuszban van ÉS a szavazás befejeződött, tiltsd le
    // Ez megakadályozza, hogy új kör induljon, amíg a játékosok az eredményeket nézik
    const hasVotingPlayer = players.some((p) => p.playerStatus === 'VOTING')
    if (hasVotingPlayer && votingStatus?.votingComplete) {
      return true
    }

    // Egyébként engedélyezd a gombot (szavazás folyamatban vagy senki sem szavaz)
    return false
  }, [players, playerId, votingStatus])

  // ============================================
  // VISSZATÉRÉSI ÉRTÉK
  // ============================================

  return {
    // Session státusz
    sessionStatus,
    winner,

    // Játékosok
    players,

    // Aktuális kör
    currentRound,
    currentRoundId,

    // Szavazás
    votingStatus,

    // UI logika
    impostorLeftBanner,
    shouldDisableRoundEnd,
  }
}
