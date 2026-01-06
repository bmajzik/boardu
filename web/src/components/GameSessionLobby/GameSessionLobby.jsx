/**
 * GAME SESSION LOBBY - ÁLTALÁNOS LOBBY UI KOMPONENS
 * ==================================================
 *
 * Ez egy ÁLTALÁNOS (game-agnostic) lobby UI komponens.
 * Megjeleníti a QR kódot, session ID-t, játékosok számát, és a "Start Game" gombot.
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGameLobby használja (wrapper komponens)
 * - Más játékok lobby komponensei is használhatják (újrafelhasználható)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: ImpostorGameLobby vagy más lobby wrapper):
 * - title: Játék címe (pl. "Impostor")
 *   Forrás: ImpostorGameLobby → InGamePage → i18n → itt
 * - payload: QR kód URL (meghívó link)
 *   Forrás: ImpostorGameLobby → InGamePage → shareUrl → itt
 *   Formátum: https://boardu.app/impostor?s=abc123
 * - sessionId: Session azonosító (megjelenítéshez, nem használat)
 *   Forrás: ImpostorGameLobby → InGamePage → URL/storage → itt
 *   Megjelenés: "Game ID: abc123" (copy-paste-elhető)
 * - numberOfPlayers: Játékosok száma
 *   Forrás: ImpostorGameLobby → InGamePage → players.length → itt
 * - isHost: Host státusz (host látja-e a "Start Game" gombot?)
 *   Forrás: ImpostorGameLobby → InGamePage → server + local state → itt
 * - onStartGame: Callback a "Start Game" gomb megnyomásakor
 *   Forrás: ImpostorGameLobby → handleStartGame → itt
 * - startingGame: Loading state (gomb disabled mutation közben)
 *   Forrás: ImpostorGameLobby → useMutation loading → itt
 * - startButtonLabel (optional): Custom "Start Game" gomb label
 *   Forrás: ImpostorGameLobby (opcionális override)
 *   Default: t('startGame') (i18n fordítás)
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → locales/*.json
 *   Használat: "Game ID", "Number of Players", "Start Game", "Wait for the game start"
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: LOBBY MEGJELENÍTÉSE (HOST)
 * -----------------------------------
 * 1. ImpostorGameLobby rendereli ezt a komponenst (isHost = true)
 * 2. UI renderelése:
 *    a) Játék címe (Typography h1)
 *    b) QR kód (react-qr-code komponens):
 *       - value: shareUrl (https://boardu.app/impostor?s=abc123)
 *       - level: 'H' (high error correction - 30% redundancia)
 *       - 240x240 pixel méret
 *       - Fehér háttér, árnyék (box-shadow)
 *    c) Session ID megjelenítése: "Game ID: abc123" (copy-paste-elhető)
 *    d) Játékosok száma: "Number of Players: 3"
 *    e) "Start Game" gomb (GameBottomSection):
 *       - Disabled ha < 3 játékos (minimum 3 kell)
 *       - Loading animation (startingGame = true mutation közben)
 *       - Info text: "Minimum 3 players required"
 *
 * FLOW 2: LOBBY MEGJELENÍTÉSE (NEM HOST)
 * ---------------------------------------
 * 1. ImpostorGameLobby rendereli ezt a komponenst (isHost = false)
 * 2. UI renderelése:
 *    a) Játék címe (Typography h1)
 *    b) QR kód (ugyanaz mint host)
 *    c) Session ID megjelenítése (ugyanaz mint host)
 *    d) Játékosok száma (ugyanaz mint host)
 *    e) "Wait for the game start" szöveg (Typography body2)
 *       - Nincs "Start Game" gomb!
 *       - Várja, hogy a host indítsa a játékot
 *
 * FLOW 3: "START GAME" GOMB MEGNYOMÁSA (HOST)
 * --------------------------------------------
 * 1. Host megnyomja a "Start Game" gombot
 *    → GameBottomSection → onStart callback → onStartGame() (prop)
 * 2. onStartGame callback hívódik:
 *    → ImpostorGameLobby → handleStartGame()
 * 3. startRound mutation indul (ImpostorGameLobby-ban):
 *    - startingGame = true (loading state)
 *    - "Start Game" gomb disabled + loading spinner
 * 4. Mutation válasz:
 *    - Session status: 'LOBBY' → 'IN_ROUND'
 *    - InGamePage poll észreveszi
 *    - Re-render: Lobby eltűnik → ImpostorGame megjelenik
 *
 * FLOW 4: JÁTÉKOSOK CSATLAKOZÁSA KÖZBEN (REAL-TIME)
 * --------------------------------------------------
 * 1. Új játékos beolvassa a QR kódot vagy beilleszti a linket
 *    → InGamePage betöltődik sessionId-vel
 *    → joinSession mutation
 * 2. InGamePage sessionPlayers query poll-ozik (1500ms):
 *    - players lista frissül
 *    - numberOfPlayers prop frissül
 * 3. GameSessionLobby re-render:
 *    - Új "Number of Players: 4" érték
 *    - Ha >= 3 játékos → "Start Game" gomb enabled
 *
 * QR KÓD RÉSZLETEK:
 * =================
 * - Library: react-qr-code (SVG alapú, skálázható)
 * - Error correction: 'H' = High (30% redundancia)
 *   Miért? Még ha része eltömődik/elmosódik, működik
 * - Méret: 240x240 pixel (fix méret, mobil optimalizált)
 * - Háttér: Fehér (bgColor: 'transparent' → parent white background)
 * - Árnyék: box-shadow (3D megjelenés)
 *
 * MINIMUM JÁTÉKOSOK LOGIKA:
 * =========================
 * - Minimum: 3 játékos (disabled={numberOfPlayers < 3})
 * - Info text: "Minimum 3 players required" (csak host látja)
 * - Miért 3? Az Impostor játékhoz kell:
 *   - 1 impostor
 *   - 2 crew (minimum, hogy játszható legyen)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GameSessionLobby (általános lobby UI)
 * ├─ Játék címe (Typography h1)
 * ├─ QR kód (QRCode komponens)
 * │  └─ payload URL (shareUrl)
 * ├─ Session ID megjelenítése (Typography + <code>)
 * ├─ Játékosok száma (Typography h3)
 * └─ Conditional rendering:
 *    ├─ isHost = true:
 *    │  └─ GameBottomSection ("Start Game" gomb)
 *    │     ├─ disabled: < 3 játékos
 *    │     ├─ loading: startingGame state
 *    │     └─ infoText: "Minimum 3 players required"
 *    └─ isHost = false:
 *       └─ "Wait for the game start" (Typography)
 *
 * STATE MANAGEMENT:
 * =================
 * - Összes state: Props (parent komponensekből)
 * - Nincs local state (presentational component)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * URL/Storage → InGamePage → ImpostorGameLobby → GameSessionLobby
 *
 * @component
 */

import React from 'react'

import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import QRCode from 'react-qr-code'

import GameBottomSection from 'src/components/GameBottomSection'

export default function GameSessionLobby({
  title,
  payload,
  sessionId,
  numberOfPlayers,
  isHost,
  onStartGame,
  startingGame = false,
  startButtonLabel,
}) {
  const { t } = useTranslation()

  return (
    <Box
      sx={{
        minHeight: 'calc(var(--vh, 1vh) * 100)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          gap: 2,
        }}
      >
        <Typography variant="h1" align="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Box
          sx={{
            p: 2,
            borderRadius: 2,
            bgcolor: 'white',
            boxShadow: '0 6px 24px rgba(0,0,0,0.12)',
          }}
        >
          <QRCode
            value={payload}
            level="H"
            bgColor="transparent"
            style={{ width: 240, height: 240 }}
          />
        </Box>
      </Box>
      <Box sx={{ mt: 2 }}>
        <Typography variant="body1" sx={{ mt: 1.5 }}>
          {t('gameId')} <code>{sessionId}</code>
        </Typography>
        <Typography variant="h3" sx={{ mt: 3 }}>
          {t('numberOfPlayers')} {numberOfPlayers}
        </Typography>
      </Box>
      {isHost && (
        <Box sx={{ mt: 'auto' }}>
          <GameBottomSection
            onStart={onStartGame}
            startLabel={startButtonLabel || t('startGame')}
            disabled={numberOfPlayers < 3}
            loading={startingGame}
            infoText={t('minPlayers')}
          />
        </Box>
      )}
      {!isHost && (
        <Box sx={{ mt: 'auto', mb: 'clamp(56px, 25vh, 160px)' }}>
          <Typography variant="body2" color="textSecondary" align="center">
            {t('waitForTheGameStart')}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
