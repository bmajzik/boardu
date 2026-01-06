/**
 * USE GAME EXIT HOOK - KILÉPÉS KEZELÉSE
 * =======================================
 *
 * Ez a hook a JÁTÉKBÓL KILÉPÉS TELJES FLOW-ját kezeli:
 * - Kilépés megerősítő dialógus state
 * - leaveSession mutation végrehajtása
 * - Storage cleanup (playerId, playerToken, isHost, creator)
 * - Navigálás home page-re
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Kilépés dialógus state kezelése (confirmExitOpen)
 * 2. leaveSession mutation végrehajtása
 * 3. Storage cleanup (4 kulcs törlése)
 * 4. Navigálás home page-re
 * 5. Direct exit (dialog nélküli kilépés - pl. impostor left esetén)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameInGame használja (Close gomb + impostor left banner)
 * - ImpostorGameRoundPlayersList használja (Close gomb)
 *
 * PARAMÉTEREK:
 * ============
 * @param {object} config - Konfiguráció objektum
 * @param {string} config.sessionId - Session azonosító
 * @param {string} config.playerId - Játékos azonosító
 * @param {string} config.playerToken - Játékos token (auth)
 * @param {string} config.gameId - Játék típusa (default: 'impostor')
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   confirmExitOpen: boolean - Kilépés dialógus megnyitva van-e
 *   leaving: boolean - leaveSession mutation folyamatban van-e
 *   handleRequestExit: function - Kilépés kezdeményezése (dialógus megnyitása)
 *   handleCancelExit: function - Kilépés visszavonása (dialógus bezárása)
 *   handleConfirmExit: function - Kilépés megerősítése (mutation + cleanup + navigate)
 *   handleDirectExit: function - Direct kilépés (cleanup + navigate, mutation nélkül)
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: KILÉPÉS KEZDEMÉNYEZÉSE (Close gomb)
 * --------------------------------------------
 * 1. User megnyomja a Close gombot (ImpostorGameInGame vagy ImpostorGameRoundPlayersList)
 *    → ButtonBar → onClick → handleRequestExit()
 * 2. handleRequestExit() végrehajtása:
 *    → setConfirmExitOpen(true)
 * 3. State frissül: confirmExitOpen = true
 * 4. Re-render:
 *    - ConfirmDialog megnyílik (VotingDialogs vagy ImpostorGameInGame-ben)
 *    - Title: "Exit"
 *    - Message: "Are you sure you want to exit?"
 *    - Primary button: "Exit" (handleConfirmExit)
 *    - Secondary button: "Cancel" (handleCancelExit)
 *
 * FLOW 2: KILÉPÉS VISSZAVONÁSA (Cancel gomb)
 * -------------------------------------------
 * 1. User megnyomja a "Cancel" gombot
 *    → ConfirmDialog → secondaryButton.onClick → handleCancelExit()
 * 2. handleCancelExit() végrehajtása:
 *    → setConfirmExitOpen(false)
 * 3. State frissül: confirmExitOpen = false
 * 4. Re-render: ConfirmDialog bezáródik
 *
 * FLOW 3: KILÉPÉS MEGERŐSÍTÉSE (Exit gomb)
 * -----------------------------------------
 * 1. User megnyomja az "Exit" gombot
 *    → ConfirmDialog → primaryButton.onClick → handleConfirmExit()
 * 2. handleConfirmExit() végrehajtása:
 *    a) leaveSession mutation hívása (ha van sessionId, playerId, playerToken):
 *       Variables: { sessionId, playerId, token: playerToken }
 *       Siker: játékos eltávolítva a session-ből (server-en)
 *       Hiba: onError: () => undefined (ignora a hibát, cleanup mindenképp)
 *    b) finally block (mindig lefut, hiba esetén is):
 *       - cleanupStorage() - 4 storage kulcs törlése
 *       - navigate(routes.home()) - vissza a főoldalra
 * 3. leaving (loading) = true (mutation közben)
 * 4. ConfirmDialog re-render: "Exit" gomb disabled
 * 5. leaving = false (mutation után)
 * 6. Navigálás: /impostor → /
 * 7. HomePage renderelődik
 *
 * FLOW 4: DIRECT EXIT (impostor left banner)
 * -------------------------------------------
 * 1. ImpostorGameInGame észreveszi: impostor kilépett
 *    → useGameStatus hook → impostorLeftBanner = true
 * 2. ConfirmDialog megnyílik (impostor left banner):
 *    - Title: "Impostor Left"
 *    - Message: "The impostor has left the game"
 *    - Primary button: "Back to Home" (handleDirectExit)
 *    - closeOnBackdrop: false (nem lehet backdrop-pal bezárni)
 *    - disableEscape: true (nem lehet ESC-vel bezárni)
 * 3. User megnyomja a "Back to Home" gombot
 *    → ConfirmDialog → primaryButton.onClick → handleDirectExit()
 * 4. handleDirectExit() végrehajtása:
 *    a) cleanupStorage() - 4 storage kulcs törlése
 *       NINCS leaveSession mutation! (impostor már kilépett, felesleges)
 *    b) navigate(routes.home()) - vissza a főoldalra
 * 5. Navigálás: /impostor → /
 * 6. HomePage renderelődik
 *
 * CLEANUP STORAGE (cleanupStorage):
 * ==================================
 * Töröl 4 storage kulcsot:
 * 1. playerId: `${gameId}:${sessionId}:playerId`
 *    Példa: 'impostor:abc123:playerId'
 * 2. playerToken: `${gameId}:${sessionId}:playerId_token`
 *    Példa: 'impostor:abc123:playerId_token'
 * 3. isHost: `${gameId}:${sessionId}:isHost`
 *    Példa: 'impostor:abc123:isHost'
 * 4. creator: `${gameId}:${sessionId}:creator`
 *    Példa: 'impostor:abc123:creator'
 *
 * Miért? Page refresh után ne legyen meg a játékos a session-ben.
 *
 * LEAV

E SESSION MUTATION:
 * ======================
 * Mutation: IMPOSTOR_LEAVE_SESSION_MUTATION
 * Input: { sessionId, playerId, token }
 * Siker: Játékos eltávolítva a session-ből (server-en)
 * Hiba: Ignora (onError: () => undefined)
 * Miért ignora? Cleanup mindenképp le kell futnia, még ha a mutation hibázik is.
 *
 * FINALLY BLOCK:
 * ==============
 * Miért? Biztosítja, hogy cleanup és navigate mindig lefutjon:
 * - Mutation siker esetén
 * - Mutation hiba esetén (pl. network error)
 * - Egyéb hiba esetén
 *
 * HASZNÁLATI ESETEK:
 * ==================
 * 1. NORMÁL KILÉPÉS (Close gomb):
 *    - handleRequestExit() → dialógus megnyitása
 *    - handleConfirmExit() → mutation + cleanup + navigate
 *
 * 2. IMPOSTOR LEFT (impostor kilépett):
 *    - handleDirectExit() → cleanup + navigate (mutation nélkül)
 *
 * 3. ELIMINÁLVA (kiszavaztak):
 *    - handleDirectExit() → cleanup + navigate (mutation nélkül)
 *    - Miért? Már nem vagy a játékban, felesleges leaveSession
 *
 * @hook
 */

import { useState } from 'react'

import { navigate, routes } from '@redwoodjs/router'
import { useMutation } from '@redwoodjs/web'

import { IMPOSTOR_LEAVE_SESSION_MUTATION } from 'src/graphql'
import * as storage from 'src/utils/storage'

export default function useGameExit({
  sessionId,
  playerId,
  playerToken,
  gameId = 'impostor',
}) {
  const [confirmExitOpen, setConfirmExitOpen] = useState(false)

  const [leaveSession, { loading: leaving }] = useMutation(
    IMPOSTOR_LEAVE_SESSION_MUTATION,
    { onError: () => undefined }
  )

  const cleanupStorage = async () => {
    try {
      await storage.removeItem(`${gameId}:${sessionId}:playerId`)
      await storage.removeItem(`${gameId}:${sessionId}:playerId_token`)
      await storage.removeItem(`${gameId}:${sessionId}:isHost`)
      await storage.removeItem(`${gameId}:${sessionId}:creator`)
    } catch {
      // no-op
    }
  }

  const handleRequestExit = () => setConfirmExitOpen(true)
  const handleCancelExit = () => setConfirmExitOpen(false)

  const handleConfirmExit = async () => {
    try {
      if (sessionId && playerId && playerToken) {
        await leaveSession({
          variables: { sessionId, playerId, token: playerToken },
        })
      }
    } finally {
      await cleanupStorage()
      navigate(routes.home())
    }
  }

  const handleDirectExit = async () => {
    await cleanupStorage()
    navigate(routes.home())
  }

  return {
    confirmExitOpen,
    leaving,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
    handleDirectExit,
  }
}
