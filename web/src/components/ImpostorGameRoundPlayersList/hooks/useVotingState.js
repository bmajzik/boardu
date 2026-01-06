import { useState, useEffect } from 'react'

/**
 * USE VOTING STATE HOOK - SZAVAZÁSI ÁLLAPOT KEZELÉSE
 * ====================================================
 *
 * Ez a hook a SZAVAZÁSI KÉPERNYŐ ÖSSZES STATE-JÉT kezeli.
 * Összefogja egy helyre az összes useState-et a jobb átláthatóság érdekében.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Kiválasztott játékos követése (selectedPlayerId)
 * 2. Szavazás állapotának követése (hasSubmittedVote)
 * 3. Szavazati számlálók tárolása (voteCounts - Map)
 * 4. Dialógusok megjelenítésének vezérlése (showVotingResult, showEliminatedDialog, showWinnerSnackbar)
 * 5. Szavazati eredmények kezelése (votingResult, resultRoundId)
 * 6. Győztes megjelenítésének kezelése (winner)
 * 7. Scroll overlay állapotok (showTopOverlay, showBottomOverlay)
 * 8. Duplikált eredmények megelőzése (seenResultIds)
 * 9. Automatikus reset új kör kezdésekor
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameRoundPlayersList használja (szavazási képernyő state kezeléséhez)
 * - useVotingFlow használja (voting status frissítéséhez)
 * - useVotingMutations használja (vote submission-höz)
 *
 * PARAMÉTEREK:
 * ============
 * @param {string} currentRoundId - Az aktuális kör azonosítója
 * @param {string} playerId - A jelenlegi játékos azonosítója
 * @param {number} currentRoundIndex - Az aktuális kör indexe
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {Object} {
 *   // Szavazási állapotok
 *   selectedPlayerId: string|null - Kiválasztott játékos ID
 *   setSelectedPlayerId: function - Setter
 *   hasSubmittedVote: boolean - Leadta-e már a szavazatát
 *   setHasSubmittedVote: function - Setter
 *   voteCounts: Map - Szavazati számlálók (playerId -> szavazatszám)
 *   setVoteCounts: function - Setter
 *   hasProcessedVotes: boolean - Feldolgozta-e már a szavazatokat
 *   setHasProcessedVotes: function - Setter
 *
 *   // Dialógusok és eredmények
 *   showVotingResult: boolean - Megjelenik-e az eredmény dialógus
 *   setShowVotingResult: function - Setter
 *   votingResult: object - Szavazási eredmény adatai
 *   setVotingResult: function - Setter
 *   resultRoundId: string - Eredményhez tartozó kör ID
 *   setResultRoundId: function - Setter
 *   showEliminatedDialog: boolean - Megjelenik-e az eliminálva dialógus
 *   setShowEliminatedDialog: function - Setter
 *   showWinnerSnackbar: boolean - Megjelenik-e a győztes snackbar
 *   setShowWinnerSnackbar: function - Setter
 *   winner: string|null - Győztes csapat (CREW/IMPOSTOR)
 *   setWinner: function - Setter
 *
 *   // Scroll overlay
 *   showTopOverlay: boolean - Megjelenik-e a felső overlay
 *   setShowTopOverlay: function - Setter
 *   showBottomOverlay: boolean - Megjelenik-e az alsó overlay
 *   setShowBottomOverlay: function - Setter
 *
 *   // Duplikált eredmények megelőzése
 *   seenResultIds: Array - Már látott eredmények ID-i
 *   setSeenResultIds: function - Setter
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. ImpostorGameRoundPlayersList rendereli ezt a hook-ot
 *    - currentRoundId, playerId, currentRoundIndex prop-okkal
 * 2. State inicializálás (useState):
 *    - selectedPlayerId = null (nincs még kiválasztott játékos)
 *    - hasSubmittedVote = false (még nem szavazott)
 *    - voteCounts = new Map() (üres szavazati térkép)
 *    - hasProcessedVotes = false (még nem feldolgoztuk a szavazatokat)
 *    - showVotingResult = false (nincs eredmény)
 *    - votingResult = null (nincs eredmény adat)
 *    - resultRoundId = null (nincs eredmény kör ID)
 *    - showEliminatedDialog = false (nincs eliminálva dialógus)
 *    - showWinnerSnackbar = false (nincs győztes snackbar)
 *    - winner = null (nincs győztes)
 *    - showTopOverlay = false (nincs felső overlay)
 *    - showBottomOverlay = false (nincs alsó overlay)
 *    - seenResultIds = [] (nincs még látott eredmény)
 * 3. Visszatérés: { selectedPlayerId, setSelectedPlayerId, ... }
 *
 * FLOW 2: AUTOMATIKUS RESET ÚJ KÖR KEZDÉSEKOR (useEffect)
 * ---------------------------------------------------------
 * 1. Új kör indul (currentRoundId változik)
 *    - Pl. 'round1' → 'round2'
 * 2. useEffect fut (dependency: [currentRoundId, playerId, currentRoundIndex]):
 *    a) setSelectedPlayerId(null) - Töröljük a kiválasztást
 *    b) setHasSubmittedVote(false) - Még nem szavazott ebben a körben
 *    c) setVoteCounts(new Map()) - Üres szavazati térkép
 *    d) setHasProcessedVotes(false) - Még nem feldolgoztuk a szavazatokat
 *    e) setShowVotingResult(false) - Nincs eredmény
 *    f) setVotingResult(null) - Nincs eredmény adat
 *    g) setSeenResultIds([]) - Töröljük a már látott eredményeket
 * 3. State frissül (tiszta állapot az új körhöz)
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Szavazási képernyő alaphelyzetben
 *    - Nincs kiválasztott játékos
 *    - Nincs leadott szavazat
 *
 * FLOW 3: JÁTÉKOS KIVÁLASZTÁSA (user interaction)
 * -------------------------------------------------
 * 1. User rákattint egy játékos kártyára (PlayerVoteCard)
 *    → onClick → handlePlayerSelect(playerId)
 *    → setSelectedPlayerId(playerId)
 * 2. selectedPlayerId frissül:
 *    - null → 'player123'
 * 3. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard megjelenik kiválasztva (isSelected === true)
 *    - VotingControls "Submit Vote" gomb enabled lesz
 *
 * FLOW 4: SZAVAZAT LEADÁSA (user interaction)
 * ---------------------------------------------
 * 1. User megnyomja a "Submit Vote" gombot (VotingControls)
 *    → onClick → handleVoteSubmit()
 *    → submitVote mutation (useVotingMutations)
 * 2. submitVote mutation onCompleted:
 *    → setHasSubmittedVote(true)
 * 3. hasSubmittedVote frissül:
 *    - false → true
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - VotingControls "Submitted" checkmark megjelenik
 *    - "Submit Vote" gomb disabled lesz
 *
 * FLOW 5: SZAVAZATI SZÁMLÁLÓK FRISSÍTÉSE (useVotingFlow)
 * --------------------------------------------------------
 * 1. useVotingFlow polling/subscription detektál új szavazatokat
 *    - votingStatus.currentVotes frissül
 * 2. useVotingFlow useEffect hívja:
 *    → setVoteCounts(newCounts)
 * 3. voteCounts frissül (Map):
 *    - Map { 'player1' => 2, 'player2' => 1, 'player3' => 0 }
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - PlayerVoteCard badge frissül (szavazatok száma megjelenik)
 *
 * FLOW 6: EREDMÉNY MEGJELENÍTÉSE (useVotingFlow)
 * ------------------------------------------------
 * 1. useVotingFlow detektál eredményt (votingStatus.voteResult)
 *    - Stabil eredmény ID generálása: "{roundIndex}-{roundId}-eliminated-{playerId}"
 * 2. useVotingFlow useEffect hívja:
 *    → setVotingResult(data)
 *    → setResultRoundId(currentRoundId)
 *    → setShowVotingResult(true)
 *    → setSeenResultIds([...prev, resultId])
 * 3. State frissül:
 *    - votingResult = { eliminatedPlayerName: 'Alice', wasImpostor: false, ... }
 *    - resultRoundId = 'round1'
 *    - showVotingResult = true
 *    - seenResultIds = ['1-round1-eliminated-player123']
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - VotingResultDialog megjelenik (showVotingResult === true)
 *
 * FLOW 7: GYŐZTES SNACKBAR MEGJELENÍTÉSE (useVotingFlow)
 * --------------------------------------------------------
 * 1. useVotingFlow detektál game over-t (votingResult.gameOver === true)
 * 2. useVotingFlow useEffect (5 másodperc timeout):
 *    → setWinner(votingResult.winner)
 *    → setShowWinnerSnackbar(true)
 * 3. State frissül:
 *    - winner = 'CREW'
 *    - showWinnerSnackbar = true
 * 4. ImpostorGameRoundPlayersList re-render:
 *    - Winner snackbar megjelenik (showWinnerSnackbar === true)
 *
 * FLOW 8: ELIMINÁLVA DIALÓGUS MEGJELENÍTÉSE (VotingDialogs)
 * -----------------------------------------------------------
 * 1. VotingDialogs detektálja: eliminált játékos === aktuális játékos
 *    → handleVotingResultClose callback
 *    → setShowEliminatedDialog(true)
 * 2. State frissül:
 *    - showEliminatedDialog = true
 * 3. ImpostorGameRoundPlayersList re-render:
 *    - Eliminated dialog megjelenik (showEliminatedDialog === true)
 *    - "You have been eliminated" üzenet
 *
 * FLOW 9: SCROLL OVERLAY FRISSÍTÉSE (useScrollOverlay)
 * ------------------------------------------------------
 * 1. User görget a játékosok listában
 *    → onScroll → handleScroll()
 *    → useScrollOverlay logic
 *    → setShowTopOverlay(true/false)
 *    → setShowBottomOverlay(true/false)
 * 2. State frissül:
 *    - showTopOverlay = true (lefele görgetett)
 *    - showBottomOverlay = false (az aljára ért)
 * 3. ImpostorGameRoundPlayersList re-render:
 *    - Felső overlay megjelenik (fade overlay)
 *    - Alsó overlay eltűnik
 *
 * AUTOMATIKUS RESET LOGIKA:
 * ==========================
 * Trigger: currentRoundId vagy currentRoundIndex változik
 * Mi történik:
 * 1. Szavazási állapotok reset (selectedPlayerId, hasSubmittedVote, voteCounts, hasProcessedVotes)
 * 2. Eredmény állapotok reset (showVotingResult, votingResult, seenResultIds)
 * 3. Dialógusok és UI állapotok NEM resetálódnak (showEliminatedDialog, showWinnerSnackbar, winner)
 *    Miért? Ezek a játék végén maradnak, nem kör végén
 * 4. Scroll overlay állapotok NEM resetálódnak (showTopOverlay, showBottomOverlay)
 *    Miért? Scroll pozíció nem változik kör váltáskor
 *
 * DUPLIKÁLT EREDMÉNYEK MEGELŐZÉSE:
 * =================================
 * - Minden eredmény kap egy egyedi ID-t: "{roundIndex}-{roundId}-{type}-{eliminatedId}"
 * - Példa: "1-round123-eliminated-player456"
 * - Példa (döntetlen): "1-round123-tie"
 * - seenResultIds array tárolja az összes látott eredmény ID-t
 * - Ha egy eredmény ID már szerepel a seenResultIds-ben, nem jelenik meg újra
 * - Miért? Polling és subscription egyidejű használata miatt duplikált eredmények jöhetnek
 *
 * STATE MANAGEMENT:
 * =================
 * - Összes state: Local state (useState)
 * - Frissítők: useVotingFlow, useVotingMutations, useScrollOverlay hook-ok
 * - Reset: useEffect (currentRoundId dependency)
 *
 * @hook
 */
export const useVotingState = (currentRoundId, playerId, currentRoundIndex) => {
  // ============================================
  // SZAVAZÁSI ÁLLAPOTOK
  // ============================================

  // Melyik játékosra szeretne szavazni a felhasználó
  const [selectedPlayerId, setSelectedPlayerId] = useState(null)

  // Leadta-e már a szavazatát ebben a körben
  const [hasSubmittedVote, setHasSubmittedVote] = useState(false)

  // Ki hány szavazatot kapott (Map formátumban: playerId -> szavazatszám)
  const [voteCounts, setVoteCounts] = useState(new Map())

  // Feldolgozta-e már a szavazatokat (auto-process flow-hoz)
  const [hasProcessedVotes, setHasProcessedVotes] = useState(false)

  // ============================================
  // DIALÓGUSOK ÉS EREDMÉNYEK
  // ============================================

  // Megjelenik-e a szavazási eredmény dialógus
  const [showVotingResult, setShowVotingResult] = useState(false)

  // A szavazási eredmény adatai (eliminált játékos, szavazatok, stb.)
  const [votingResult, setVotingResult] = useState(null)

  // Az eredményhez tartozó kör ID-ja (mentjük, hogy később acknowledge-elhessük)
  const [resultRoundId, setResultRoundId] = useState(null)

  // Megjelenik-e az "eliminálva lettél" dialógus
  const [showEliminatedDialog, setShowEliminatedDialog] = useState(false)

  // Megjelenik-e a győztes snackbar (játék vége után)
  const [showWinnerSnackbar, setShowWinnerSnackbar] = useState(false)

  // A győztes csapat ('CREW' vagy 'IMPOSTOR')
  const [winner, setWinner] = useState(null)

  // ============================================
  // SCROLL OVERLAY ÁLLAPOTOK
  // ============================================

  // Megjelenik-e a felső elmosódó overlay (amikor lefele görgetve van)
  const [showTopOverlay, setShowTopOverlay] = useState(false)

  // Megjelenik-e az alsó elmosódó overlay (amikor felfele görgetve van)
  const [showBottomOverlay, setShowBottomOverlay] = useState(false)

  // ============================================
  // DUPLIKÁLT EREDMÉNYEK MEGELŐZÉSE
  // ============================================

  // Már láttuk ezeket az eredményeket (hogy ne jelenjenek meg duplán)
  // Minden eredmény kap egy egyedi ID-t: "{roundIndex}-{roundId}-{type}-{eliminatedId}"
  const [seenResultIds, setSeenResultIds] = useState([])

  // ============================================
  // AUTOMATIKUS RESET ÚJ KÖR KEZDÉSEKOR
  // ============================================

  /**
   * Amikor új kör kezdődik, az összes szavazási állapotot alaphelyzetbe állítjuk.
   * Ez biztosítja, hogy minden kör tiszta lappal induljon.
   *
   * Trigger: currentRoundId vagy currentRoundIndex változása
   */
  useEffect(() => {
    if (currentRoundId) {
      setSelectedPlayerId(null) // Töröljük a kiválasztást
      setHasSubmittedVote(false) // Még nem szavazott ebben a körben
      setVoteCounts(new Map()) // Üres szavazati térkép
      setHasProcessedVotes(false) // Még nem feldolgoztuk a szavazatokat
      setShowVotingResult(false) // Nincs eredmény
      setVotingResult(null) // Nincs eredmény adat
      setSeenResultIds([]) // Töröljük a már látott eredményeket
    }
  }, [currentRoundId, playerId, currentRoundIndex])

  // Visszaadjuk az összes state-et és setter-t
  return {
    // Szavazási állapotok
    selectedPlayerId,
    setSelectedPlayerId,
    hasSubmittedVote,
    setHasSubmittedVote,
    voteCounts,
    setVoteCounts,
    hasProcessedVotes,
    setHasProcessedVotes,

    // Dialógusok és eredmények
    showVotingResult,
    setShowVotingResult,
    votingResult,
    setVotingResult,
    resultRoundId,
    setResultRoundId,
    showEliminatedDialog,
    setShowEliminatedDialog,
    showWinnerSnackbar,
    setShowWinnerSnackbar,
    winner,
    setWinner,

    // Scroll overlay
    showTopOverlay,
    setShowTopOverlay,
    showBottomOverlay,
    setShowBottomOverlay,

    // Duplikált eredmények megelőzése
    seenResultIds,
    setSeenResultIds,
  }
}
