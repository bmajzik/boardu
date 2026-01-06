/**
 * IMPOSTOR GAME LOBBY - LOBBY WRAPPER KOMPONENS
 * ==============================================
 *
 * Ez a komponens az Impostor játék LOBBY WRAPPER-je.
 * Egy vékony réteg a GameSessionLobby felett, ami kezeli a játék-specifikus
 * "Start Game" logikát (startRound mutation).
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: InGamePage.jsx → game.LobbyComponent):
 * - title: Játék címe (pl. "Impostor")
 *   Forrás: InGamePage → t(game.title) → i18n → itt
 * - payload: QR kód URL (meghívó link)
 *   Forrás: InGamePage → shareUrl → itt
 *   Formátum: https://boardu.app/impostor?s=abc123
 * - sessionId: Session azonosító
 *   Forrás: InGamePage → URL/storage → itt
 * - numberOfPlayers: Játékosok száma
 *   Forrás: InGamePage → players.length → itt
 * - isHost: Host státusz (host-e az aktuális játékos?)
 *   Forrás: InGamePage → server + local state → itt
 * - playerId: Játékos azonosító
 *   Forrás: InGamePage → useSessionJoin → storage → itt
 * - playerToken: Játékos token (auth)
 *   Forrás: InGamePage → useSessionJoin → storage → itt
 *
 * GRAPHQL MUTATIONS:
 * - startRound (IMPOSTOR_START_ROUND_MUTATION): Új kör indítása
 *   Input: sessionId, playerId, playerToken, locale, fallback
 *   Output: Round létrehozva, session status 'LOBBY' → 'IN_ROUND'
 *
 * I18N (internationalization):
 * - i18n.language: Aktuális nyelv (pl. 'en' vagy 'hu')
 *   Forrás: react-i18next → useTranslation hook
 *   Használat: startRound mutation locale paramétere
 *   Miért? A szavak nyelve a host nyelvétől függ!
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: LOBBY MEGJELENÍTÉSE
 * ----------------------------
 * 1. InGamePage rendereli ezt a komponenst
 *    - Feltétel: myPlayerId létezik ÉS sessionStatus === 'LOBBY'
 * 2. Props átadása (title, payload, sessionId, stb.)
 * 3. GameSessionLobby renderelődik:
 *    - QR kód (payload URL)
 *    - Játékosok listája (numberOfPlayers alapján poll-ozás InGamePage-ben)
 *    - "Start Game" gomb (csak ha isHost === true)
 *
 * FLOW 2: "START GAME" GOMB MEGNYOMÁSA
 * -------------------------------------
 * 1. Host megnyomja a "Start Game" gombot
 *    → GameSessionLobby → onStartGame callback → handleStartGame()
 * 2. Validálás:
 *    - isHost === true? (csak host indíthat)
 *    - sessionId, playerId, playerToken létezik?
 * 3. startRound mutation hívása:
 *    Input: {
 *      sessionId: 'abc123',
 *      playerId: 'player1',
 *      token: 'jwt-token',
 *      locale: 'en', // host nyelve (szavak nyelve)
 *      fallback: 'en' // ha nincs fordítás, en lesz
 *    }
 * 4. Server feldolgozás:
 *    a) Új Round létrehozása (index: 0)
 *    b) Word assignment (szavak kiosztása):
 *       - 1 játékos: IMPOSTOR
 *       - Többi: crew szó (locale alapján, pl. "Apple", "Banana")
 *    c) Session status frissítése: 'LOBBY' → 'IN_ROUND'
 * 5. InGamePage sessionStatus query poll észreveszi a változást:
 *    - isInGame = true (status === 'IN_ROUND')
 *    - Re-render: LobbyComponent eltűnik → game.Component (ImpostorGame) megjelenik
 * 6. ImpostorGame életciklusa kezdődik (lásd ImpostorGame.jsx dokumentáció)
 *
 * MIÉRT VAN KÜLÖN LOCALE PARAMÉTER?
 * ==================================
 * - A crew szavak nyelve a HOST nyelvétől függ!
 * - Példa:
 *   - Host nyelve: 'hu' → szavak: "Alma", "Banán", "Szilva"
 *   - Host nyelve: 'en' → szavak: "Apple", "Banana", "Plum"
 * - Fallback: Ha nincs fordítás (pl. új nyelv), 'en' lesz a fallback
 * - Impostor mindig "IMPOSTOR" (nem fordított)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * ImpostorGameLobby (wrapper - játék-specifikus logika)
 * └─ GameSessionLobby (általános lobby UI)
 *    ├─ QR kód (payload URL megosztása)
 *    ├─ Játékosok száma (numberOfPlayers)
 *    └─ "Start Game" gomb (csak host látja)
 *       ├─ onStartGame callback → handleStartGame()
 *       └─ startingGame loading state (gomb disabled mutation közben)
 *
 * STATE MANAGEMENT:
 * =================
 * - startingRound: useMutation loading state (gomb disabled/enabled)
 * - Összes többi state: Props (parent InGamePage-ből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * URL → InGamePage → ImpostorGameLobby → GameSessionLobby
 *
 * @component
 */

import React from 'react'

import { useTranslation } from 'react-i18next'

import { useMutation } from '@redwoodjs/web'

import GameSessionLobby from 'src/components/GameSessionLobby'
import { IMPOSTOR_START_ROUND_MUTATION } from 'src/graphql'

export default function ImpostorGameLobby({
  title,
  payload,
  sessionId,
  numberOfPlayers,
  isHost,
  playerId,
  playerToken,
}) {
  const { i18n } = useTranslation()

  const [startRound, { loading: startingRound }] = useMutation(
    IMPOSTOR_START_ROUND_MUTATION
  )

  const handleStartGame = () => {
    if (!isHost || !sessionId || !playerId || !playerToken) return
    startRound({
      variables: {
        sessionId,
        playerId,
        token: playerToken,
        locale: i18n.language,
        fallback: 'en',
      },
    }).catch((e) => {
      console.error('startRound error:', e)
    })
  }

  return (
    <GameSessionLobby
      title={title}
      payload={payload}
      sessionId={sessionId}
      numberOfPlayers={numberOfPlayers}
      isHost={isHost}
      onStartGame={handleStartGame}
      startingGame={startingRound}
    />
  )
}
