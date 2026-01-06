import React from 'react'

import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

import ImpostorGameInGame from 'src/components/ImpostorGameInGame'
import ImpostorGameRoundPlayersList from 'src/components/ImpostorGameRoundPlayersList'
import { GAMES } from 'src/games'

import { useWordAssignment, useGameRoundFlow } from './hooks'

/**
 * IMPOSTOR GAME FŐKOMPONENS
 * ==========================
 *
 * Ez a komponens az Impostor játék KÖZPONTI KOORDINÁTORA.
 * Két fő nézet között vált: InGame (szó megjelenítés) és RoundPlayersList (szavazás).
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: InGamePage.jsx):
 * - sessionId: Session ID (URL paraméter → InGamePage → itt)
 * - playerId: Player ID (localStorage → InGamePage → itt)
 * - playerToken: Player token (localStorage → InGamePage → itt)
 * - players: Session játékosai (GraphQL query → InGamePage → itt)
 *
 * CUSTOM HOOKS (lokálisan):
 * - useWordAssignment: Word assignment lekérdezése (GraphQL query: GET_WORD_ASSIGNMENT)
 *   → myWord (string): A játékos szava ("Alma" vagy "IMPOSTOR")
 *   → hasAssignment (boolean): Van-e már word assignment?
 *   → Polling: 2 másodpercenként újra lekérdezi, amíg nincs assignment
 *
 * - useGameRoundFlow: Navigáció InGame ↔ RoundPlayersList között
 *   → roundPlayers (array): A szavazásban résztvevő játékosok
 *   → showRoundPlayers (boolean): Melyik képernyő látszik?
 *   → handleRoundEnd: Callback a "Kör vége" gombra → showRoundPlayers = true
 *   → handleRoundBack: Callback szavazás után → showRoundPlayers = false
 *
 * KONSTANSOK:
 * - game (GAMES['impostor']): Játék konfiguráció (title, ikon, stb.)
 *   Forrás: src/games.js (statikus konfig)
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * 1. KOMPONENS BETÖLTŐDIK:
 *    - Parent (InGamePage) meghívja ezt a komponenst
 *    - Props: sessionId, playerId, playerToken, players
 *
 * 2. WORD ASSIGNMENT LEKÉRDEZÉSE (useWordAssignment hook):
 *    a) GraphQL query: GET_WORD_ASSIGNMENT(sessionId, playerId, token)
 *    b) Ha nincs még assignment:
 *       → hasAssignment = false
 *       → myWord = undefined
 *       → Polling 2 másodpercenként újra lekérdezi
 *    c) Ha van assignment:
 *       → hasAssignment = true
 *       → myWord = "Alma" (vagy "IMPOSTOR")
 *       → Polling leáll
 *
 * 3. RENDER (kezdeti állapot):
 *    - showRoundPlayers = false (useGameRoundFlow hook)
 *    → ImpostorGameInGame komponens renderelődik
 *    → word prop:
 *      - Ha hasAssignment = false → "Loading..." (t('loading'))
 *      - Ha hasAssignment = true → "Alma" (myWord)
 *
 * 4. USER AKCIÓ - "KÖR VÉGE" GOMB (ImpostorGameInGame):
 *    a) User megnyomja a "Kör vége" gombot
 *       → onRoundEnd callback hívódik
 *       → handleRoundEnd() hívódik (useGameRoundFlow hook)
 *    b) State frissül:
 *       → showRoundPlayers = true
 *       → roundPlayers = players (minden játékos a szavazásban)
 *    c) Re-render:
 *       → ImpostorGameInGame eltűnik
 *       → ImpostorGameRoundPlayersList megjelenik
 *
 * 5. SZAVAZÁSI KÉPERNYŐ (ImpostorGameRoundPlayersList):
 *    - User szavaz egy játékosra
 *    - Eredmények megjelennek
 *    - "Vissza" gomb (vagy automatikus redirect)
 *       → onRoundEnd callback hívódik
 *       → handleRoundBack() hívódik (useGameRoundFlow hook)
 *    - State frissül:
 *       → showRoundPlayers = false
 *    - Re-render:
 *       → ImpostorGameRoundPlayersList eltűnik
 *       → ImpostorGameInGame újra megjelenik
 *
 * 6. ÚJ KÖR KEZDŐDIK (ha a játék folytatódik):
 *    - useWordAssignment hook újra polling-ol
 *    - Új word assignment érkezik
 *    - Ciklus kezdődik elölről (3. lépéstől)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * ImpostorGame (központi koordinátor)
 * ├─ useWordAssignment hook (GraphQL query + polling)
 * ├─ useGameRoundFlow hook (navigáció state)
 * ├─ ImpostorGameInGame (szó megjelenítése)
 * │  ├─ GameCard (word display)
 * │  ├─ "Kör vége" gomb
 * │  └─ "Kilépés" gomb
 * └─ ImpostorGameRoundPlayersList (szavazás)
 *    ├─ PlayerVoteCard (játékos kártyák)
 *    ├─ "Szavazok" gomb
 *    └─ VotingDialogs (megerősítés, eredmények)
 *
 * STATE MANAGEMENT:
 * =================
 * - Word assignment: GraphQL query (server state)
 * - Round navigation: Local state (useGameRoundFlow hook)
 * - Player data: Props (parent state)
 *
 * @component
 */

export default function ImpostorGame({
  sessionId,
  playerId,
  players,
  playerToken,
}) {
  const { t } = useTranslation()
  const game = GAMES['impostor']

  // ============================================
  // WORD ASSIGNMENT HOOK
  // ============================================
  // Word assignment query + polling

  const { myWord, hasAssignment } = useWordAssignment(
    sessionId,
    playerId,
    playerToken
  )

  // ============================================
  // GAME ROUND FLOW HOOK
  // ============================================
  // Round navigation (InGame ↔ RoundPlayersList)

  const { roundPlayers, showRoundPlayers, handleRoundEnd, handleRoundBack } =
    useGameRoundFlow(players)

  // ============================================
  // RENDER
  // ============================================

  return (
    <Box>
      {/* InGame képernyő: Word assignment megjelenítése */}
      {!showRoundPlayers && (
        <ImpostorGameInGame
          title={t(game.title)}
          word={hasAssignment ? myWord : t('loading')}
          onRoundEnd={handleRoundEnd}
          sessionId={sessionId}
          playerId={playerId}
          playerToken={playerToken}
        />
      )}

      {/* Szavazási képernyő: Round players list */}
      {showRoundPlayers && (
        <ImpostorGameRoundPlayersList
          title={t(game.title)}
          players={roundPlayers}
          onRoundEnd={handleRoundBack}
          sessionId={sessionId}
          playerId={playerId}
          playerToken={playerToken}
        />
      )}
    </Box>
  )
}
