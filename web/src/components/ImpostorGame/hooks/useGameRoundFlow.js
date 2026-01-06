import { useState } from 'react'

/**
 * USE GAME ROUND FLOW HOOK - KÖR NAVIGÁCIÓ KEZELÉSE
 * ===================================================
 *
 * Ez a hook a KÖR NAVIGÁCIÓS FLOW-t kezeli az Impostor játékban:
 * - Átváltás játék képernyő (ImpostorGameInGame) ↔ szavazási képernyő (ImpostorGameRoundPlayersList) között
 * - Round players state kezelése
 * - Round end: Átváltás szavazási képernyőre
 * - Round back: Visszatérés a játék képernyőre
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Round players state kezelése (roundPlayers)
 * 2. Computed value: showRoundPlayers (van-e szavazási képernyő)
 * 3. handleRoundEnd: Átváltás szavazási képernyőre
 * 4. handleRoundBack: Visszatérés a játék képernyőre
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGame használja (képernyő navigációhoz)
 * - Átváltás játék ↔ szavazás között
 *
 * PARAMÉTEREK:
 * ============
 * @param {Array} players - A játékosok listája (session-ből)
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   roundPlayers: Array - Játékosok listája szavazáshoz
 *   showRoundPlayers: boolean - Látszik-e a szavazási képernyő
 *   handleRoundEnd: function - Átváltás szavazási képernyőre
 *   handleRoundBack: function - Visszatérés a játék képernyőre
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. ImpostorGame rendereli ezt a hook-ot
 *    - players prop-pal (session játékosok listája)
 * 2. State inicializálás:
 *    - roundPlayers = [] (üres lista)
 * 3. Computed value:
 *    - showRoundPlayers = false (roundPlayers.length === 0)
 * 4. Visszatérés: { roundPlayers, showRoundPlayers, handleRoundEnd, handleRoundBack }
 * 5. ImpostorGame conditional rendering:
 *    - showRoundPlayers === false → ImpostorGameInGame látszik
 *
 * FLOW 2: ROUND END GOMB MEGNYOMÁSA (átváltás szavazásra)
 * ---------------------------------------------------------
 * 1. User megnyomja a "Round End" gombot (ImpostorGameInGame ButtonBar-ban)
 *    → onClick → handleRoundEnd()
 * 2. handleRoundEnd() végrehajtása:
 *    → setRoundPlayers(players) - players másolása roundPlayers-be
 * 3. State frissül:
 *    - roundPlayers = [player1, player2, player3, ...]
 * 4. Computed value frissül:
 *    - showRoundPlayers = true (roundPlayers.length > 0)
 * 5. ImpostorGame re-render (conditional rendering):
 *    - showRoundPlayers === true → ImpostorGameRoundPlayersList látszik
 *    - ImpostorGameInGame eltűnik
 * 6. ImpostorGameRoundPlayersList megjelenik:
 *    - Szavazási képernyő megnyílik
 *    - roundPlayers prop átadva (játékosok listája szavazáshoz)
 *
 * FLOW 3: SZAVAZÁS UTÁN VISSZATÉRÉS (round back)
 * ------------------------------------------------
 * 1. User lezárja a szavazási eredményeket (VotingDialogs → "Continue" gomb)
 *    → onRoundEnd callback (ImpostorGameRoundPlayersList → ImpostorGame)
 *    → handleRoundBack()
 * 2. handleRoundBack() végrehajtása:
 *    → setRoundPlayers([]) - roundPlayers törlése (üres lista)
 * 3. State frissül:
 *    - roundPlayers = []
 * 4. Computed value frissül:
 *    - showRoundPlayers = false (roundPlayers.length === 0)
 * 5. ImpostorGame re-render (conditional rendering):
 *    - showRoundPlayers === false → ImpostorGameInGame látszik
 *    - ImpostorGameRoundPlayersList eltűnik
 * 6. ImpostorGameInGame megjelenik:
 *    - Játék képernyő visszajön
 *    - Új kör indítható
 *
 * FLOW 4: ELIMINÁLVA (kiszavazva lettél)
 * ----------------------------------------
 * 1. User lezárja az eliminálva dialógust (VotingDialogs → "Back to Home" gomb)
 *    → eliminálva callback → handleDirectExit (useGameExit hook)
 *    → navigate(routes.home())
 * 2. Navigálás HomePage-re (nem kell handleRoundBack hívni)
 * 3. Játék vége
 *
 * FLOW 5: JÁTÉK VÉGE (game over)
 * --------------------------------
 * 1. Szavazás után game over (crew vagy impostor nyert)
 *    → VotingDialogs → "Back to Home" gomb
 *    → navigate(routes.home())
 * 2. Navigálás HomePage-re (nem kell handleRoundBack hívni)
 * 3. Játék vége
 *
 * COMPUTED VALUE LOGIKA:
 * =======================
 * - showRoundPlayers = roundPlayers.length > 0
 *   Ha van játékos a roundPlayers listában → true (szavazási képernyő)
 *   Ha üres a lista → false (játék képernyő)
 *
 * STATE MANAGEMENT:
 * =================
 * - roundPlayers: Local state (useState)
 *   Forrás: players prop (session játékosok listája)
 *   Frissítés: handleRoundEnd (másolás) vagy handleRoundBack (törlés)
 *
 * KOMPONENS NAVIGÁCIÓ:
 * ====================
 * ImpostorGame (parent hook)
 * └─ Conditional rendering:
 *    ├─ showRoundPlayers === false:
 *    │  └─ ImpostorGameInGame (játék képernyő)
 *    │     └─ "Round End" gomb → handleRoundEnd
 *    └─ showRoundPlayers === true:
 *       └─ ImpostorGameRoundPlayersList (szavazási képernyő)
 *          └─ onRoundEnd callback → handleRoundBack
 *
 * @hook
 */

export function useGameRoundFlow(players) {
  // ============================================
  // ROUND PLAYERS STATE
  // ============================================

  const [roundPlayers, setRoundPlayers] = useState([])

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const showRoundPlayers = roundPlayers.length > 0

  // ============================================
  // EVENT HANDLERS
  // ============================================

  /**
   * Kör vége: Átváltás szavazási képernyőre
   */
  const handleRoundEnd = () => setRoundPlayers(players)

  /**
   * Vissza a játékba: Szavazási képernyő bezárása
   */
  const handleRoundBack = () => setRoundPlayers([])

  // ============================================
  // RETURN
  // ============================================

  return {
    roundPlayers,
    showRoundPlayers,
    handleRoundEnd,
    handleRoundBack,
  }
}
