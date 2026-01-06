/**
 * IN-GAME PAGE - KÖZPONTI JÁTÉK OLDAL
 * ====================================
 *
 * Ez a komponens a TELJES JÁTÉK ÉLETCIKLUSÁT kezeli:
 * 1. Session létrehozása/csatlakozás
 * 2. Lobby kezelése (játékosok várakozása)
 * 3. Játék indítása (game.Component renderelése = ImpostorGame)
 * 4. Játék közbeni állapot kezelése
 * 5. Játék vége, cleanup, kilépés
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * URL PARAMÉTEREK (RedwoodJS Router):
 * - gameId: Játék típusa (/impostor, /drawing, stb.)
 *   Forrás: URL path → useParams() → gameId
 * - sessionId: Session azonosító (ha másvalaki meghívott)
 *   Forrás: URL query (?s=abc123) → URLSearchParams → sessionIdFromUrl
 *   Fallback: sessionStorage → új generált (generateShortId())
 *
 * LOCALSTORAGE/SESSIONSTORAGE (natív storage):
 * - playerId: Játékos azonosító (JWT-ben van, storage-ban cache-elve)
 *   Forrás: useSessionJoin hook → joinSession mutation → storage (custom storage.js)
 * - playerToken: Játékos token (auth)
 *   Forrás: useSessionJoin hook → joinSession mutation → storage
 * - isHost: Host státusz
 *   Forrás: joinSession mutation response → storage.setItem(hostKey, '1')
 * - creator: Session creator-e
 *   Forrás: startSession mutation után → storage.setItem(creatorKey, '1')
 * - sessionId: Session ID (sessionStorage cache)
 *   Forrás: URL query vagy új generált → sessionStorage
 *
 * GRAPHQL QUERIES (server state):
 * - sessionPlayers (IMPOSTOR_SESSION_PLAYERS_QUERY):
 *   → players: [{id, name, isHost, isEliminated, ...}, ...]
 *   Polling: 1500ms (gyors lobby frissítés)
 * - sessionStatus (IMPOSTOR_SESSION_STATUS_QUERY):
 *   → status: 'LOBBY' | 'IN_ROUND' | 'FINISHED' | 'CANCELLED'
 *   → winner: 'CREW' | 'IMPOSTOR' | null
 *   Polling: 1500ms (gyors állapot frissítés)
 *
 * GRAPHQL MUTATIONS (user akciók):
 * - startSession: Új session létrehozása (amikor a user elindítja a játékot)
 *   Input: gameKey, sessionId
 *   Output: success status
 * - joinSession: Csatlakozás session-höz (név beírása után)
 *   Input: sessionId, name, makeHost (creator esetén true)
 *   Output: playerId, playerToken, isHost
 * - leaveSession: Kilépés session-ből (back gomb, exit gomb)
 *   Input: sessionId, playerId
 *   Output: success status
 *
 * KONSTANSOK:
 * - game (GAMES[gameId]): Játék konfiguráció objektum
 *   Forrás: src/games.js (statikus konfig)
 *   Tartalmaz: title, Component (ImpostorGame), LobbyComponent, mutations, queries
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: SESSION LÉTREHOZÁSA (creator)
 * --------------------------------------
 * 1. User a HomePage-en megnyomja az "Impostor" kártyát
 *    → navigate(routes.game({ id: 'impostor' })) → GamePage
 * 2. GamePage: "Create Game" gomb
 *    → startSession mutation → navigate(routes.inGame({ id: 'impostor' }) + ?s=sessionId)
 * 3. InGamePage betöltődik sessionIdFromUrl-lel
 * 4. sessionId beállítása URL-ből
 * 5. sessionStorage.setItem(sessionStorageKey, sessionId) - mentés
 * 6. URL tisztítása (history.replaceState) - ?s= query param eltávolítása
 * 7. startSession mutation NEM hívódik (mert sessionIdFromUrl létezik)
 * 8. storage.setItem(creatorKey, '1') NEM történik meg (mert sessionIdFromUrl létezik)
 * 9. Lobby megjelenik (GameJoinPanel - név bekérése)
 *
 * FLOW 2: SESSION LÉTREHOZÁSA (új generált sessionId)
 * ---------------------------------------------------
 * 1. User direkt URL-lel érkezik: /impostor (nincs ?s= param)
 * 2. sessionId = generateShortId() (új random ID)
 * 3. sessionStorage-ból nincs érték (vagy nem létezik)
 * 4. startSession mutation hívása (useEffect)
 *    → sessionId mentése server-en
 * 5. storage.setItem(creatorKey, '1') - jelöljük, hogy ez a creator
 * 6. sessionStorage.setItem(sessionStorageKey, sessionId)
 * 7. Lobby megjelenik (GameJoinPanel - név bekérése)
 *
 * FLOW 3: CSATLAKOZÁS SESSION-HÖZ (másvalaki hívott meg)
 * -------------------------------------------------------
 * 1. User megkapja a meghívó linket: /impostor?s=abc123
 * 2. sessionId = 'abc123' (URL-ből)
 * 3. sessionStorage.setItem(sessionStorageKey, 'abc123')
 * 4. URL tisztítása (history.replaceState) - ?s= eltávolítása
 * 5. startSession mutation NEM hívódik (sessionIdFromUrl létezik)
 * 6. Lobby megjelenik (GameJoinPanel - név bekérése)
 *
 * FLOW 4: NÉV BEÍRÁSA ÉS CSATLAKOZÁS (joinSession)
 * -------------------------------------------------
 * 1. User beírja a nevét: "Alice"
 * 2. "Join" gomb megnyomása
 *    → joinStart() (useSessionJoin hook)
 * 3. joinSession mutation hívása:
 *    Input: { sessionId, name: "Alice", makeHost: (creator === '1') }
 * 4. Server válasz: { playerId, playerToken, isHost }
 * 5. storage.setItem(storageKey, playerId) - mentés localStorage-ba
 * 6. storage.setItem(hostKey, '1') - ha isHost === true
 * 7. setIsHostLocal(true) - local state frissítés
 * 8. setJustJoined(true) - 5 másodpercig true (player detection skip)
 * 9. Lobby frissül: GameJoinPanel eltűnik → LobbyComponent megjelenik
 *
 * FLOW 5: LOBBY (játékosok várakozása)
 * -------------------------------------
 * 1. sessionPlayers query poll-ozik (1500ms intervallum)
 *    → players lista frissül real-time (új játékosok csatlakozása)
 * 2. sessionStatus query poll-ozik (1500ms intervallum)
 *    → status: 'LOBBY'
 * 3. LobbyComponent renderelése:
 *    - QR kód (shareUrl megosztása)
 *    - Játékosok listája (ImpostorGameLobby)
 *    - "Start Game" gomb (csak host látja)
 * 4. Host megnyomja a "Start Game" gombot
 *    → startGameSession mutation (LobbyComponent-ben)
 * 5. Server status frissül: 'LOBBY' → 'IN_ROUND'
 * 6. sessionStatus query poll észreveszi a változást
 * 7. InGamePage re-render: isInGame = true
 * 8. game.Component (ImpostorGame) renderelődik
 *
 * FLOW 6: JÁTÉK KÖZBEN (IN_ROUND állapot)
 * ----------------------------------------
 * 1. isInGame = true (status === 'IN_ROUND' || 'FINISHED')
 * 2. Render: <game.Component /> = <ImpostorGame />
 * 3. Props átadása ImpostorGame-nek:
 *    - sessionId (URL/storage)
 *    - playerId (storage/useSessionJoin)
 *    - playerToken (storage/useSessionJoin)
 *    - players (sessionPlayers query)
 *    - sessionStatus ('IN_ROUND')
 *    - winner (null vagy 'CREW'/'IMPOSTOR')
 *    - isHost (server + local)
 * 4. ImpostorGame saját életciklusa (lásd ImpostorGame.jsx dokumentáció)
 * 5. Játék közben folyamatos polling:
 *    - sessionPlayers (1500ms)
 *    - sessionStatus (1500ms)
 *
 * FLOW 7: PLAYER DETECTION (kilépett játékos észlelése)
 * ------------------------------------------------------
 * 1. useEffect poll-ozza a players listát (sessionPlayers query)
 * 2. Minden poll után ellenőrzi: myPlayerId benne van-e a players-ben?
 * 3. HA NINCS (másik eszközön kilépett, vagy host kick-elte):
 *    a) storage.removeItem(storageKey, hostKey) - tisztítás
 *    b) window.location.reload() - oldal újratöltése
 *    c) Újratöltés után: nincs playerId → Lobby (név bekérése újra)
 * 4. KIVÉTELEK (nem reload-ol):
 *    - justJoined === true (5 másodpercig, join után)
 *    - sessionStatus === 'FINISHED' || 'CANCELLED' + players.length === 0
 *      → navigate(routes.home()) (nem reload, hanem home redirect)
 *
 * FLOW 8: SESSION VÉGE (FINISHED állapot)
 * ----------------------------------------
 * 1. Session állapot: 'FINISHED' (minden játékos kilépett vagy host befejezte)
 * 2. sessionPlayers query: players.length === 0 (server tisztította)
 * 3. Player detection useEffect észreveszi
 * 4. Cleanup:
 *    a) storage.removeItem(storageKey, hostKey, creatorKey)
 *    b) sessionStorage.removeItem(sessionStorageKey)
 * 5. navigate(routes.home()) - redirect home page-re
 *
 * FLOW 9: KILÉPÉS (Back gomb)
 * ----------------------------
 * Két eset van a felhasználó státusza alapján:
 *
 * A) NÉV BEÍRÁS KÉPERNYŐRŐL (nincs playerId):
 *    1. User megnyomja a Back gombot
 *       → handleBackFromNameInput() hívódik (nincs megerősítő dialógus)
 *    2. cancelEmptySession mutation hívása:
 *       Input: { sessionId }
 *    3. Server CANCELLED-re állítja a session-t (ha üres)
 *    4. Cleanup: storage.removeItem(creatorKey), sessionStorage törlés
 *    5. navigate(routes.home())
 *
 * B) QR KÓDOS LOBBY-BÓL (van playerId):
 *    1. User megnyomja a Back gombot
 *       → handleRequestExit() hívódik (useGameExit hook)
 *    2. Megerősítő dialógus megjelenik
 *    3. User megerősíti → handleConfirmExit()
 *    4. leaveSession mutation hívása:
 *       Input: { sessionId, playerId, token }
 *    5. Server eltávolítja a játékost:
 *       - Ha utolsó játékos → session status = CANCELLED
 *       - Ha maradnak játékosok → session status marad LOBBY
 *    6. Cleanup és navigate(routes.home())
 *
 * SHARE URL GENERÁLÁSA:
 * =====================
 * - shareUrl = `${baseUrl}/impostor?s=${sessionId}`
 * - baseUrl:
 *   - Vercel production: https://[vercel-url]
 *   - Local dev: http://localhost:8910
 * - shareUrl-t QR kódban mutatja a LobbyComponent
 * - Másik játékos beolvassa QR kódot → FLOW 3 (csatlakozás)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * InGamePage (központi session/lobby/game koordinátor)
 * ├─ URL/Storage kezelés (sessionId, playerId, playerToken)
 * ├─ GraphQL queries (sessionPlayers, sessionStatus)
 * ├─ GraphQL mutations (startSession, joinSession, leaveSession)
 * ├─ useSessionJoin hook (join flow kezelése)
 * ├─ Player detection (kilépett játékos észlelése)
 * ├─ Share URL generálás (QR kód link)
 * │
 * └─ Conditional Rendering:
 *    │
 *    ├─ Lobby (sessionStatus === 'LOBBY'):
 *    │  ├─ GameTopSection (header + back gomb)
 *    │  ├─ GameJoinPanel (név beírása, join gomb) - ha nincs playerId
 *    │  └─ LobbyComponent (játékosok lista + QR kód) - ha van playerId
 *    │
 *    └─ In-Game (sessionStatus === 'IN_ROUND' | 'FINISHED'):
 *       └─ game.Component (ImpostorGame)
 *          ├─ Props: sessionId, playerId, playerToken, players, sessionStatus, winner, isHost
 *          └─ Teljes játék lifecycle (lásd ImpostorGame.jsx)
 *
 * STATE MANAGEMENT:
 * =================
 * - Session ID: URL query → sessionStorage → local state (useState)
 * - Player data: useSessionJoin hook → localStorage (storage.js)
 * - Players list: GraphQL query (server state) + polling (1500ms)
 * - Session status: GraphQL query (server state) + polling (1500ms)
 * - Host status: Server (isHost response) + Local (isHostLocal state)
 * - Name input: Local state (name, setName - useSessionJoin hook)
 *
 * STORAGE KEYS:
 * =============
 * - sessionStorageKey: `boardu:${gameId}:currentSession` → sessionId
 * - storageKey: `${gameId}:${sessionId}:playerId` → playerId
 * - hostKey: `${gameId}:${sessionId}:isHost` → '1' vagy null
 * - creatorKey: `${gameId}:${sessionId}:creator` → '1' vagy null
 *
 * @component
 */

import React, { useEffect, useMemo, useState } from 'react'

import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { useParams, useLocation, routes, navigate } from '@redwoodjs/router'
import { useMutation, useQuery } from '@redwoodjs/web'

import ConfirmDialog from 'src/components/ConfirmDialog'
import GameJoinPanel from 'src/components/GameJoinPanel/GameJoinPanel'
import GameTopSection from 'src/components/GameTopSection'
import { GAMES } from 'src/games'
import { CANCEL_EMPTY_SESSION_MUTATION } from 'src/graphql'
import { useGameExit } from 'src/hooks'
import useSessionJoin from 'src/hooks/useSessionJoin/useSessionJoin'
import { generateShortId } from 'src/utils/randomId/randomId'
import * as storage from 'src/utils/storage'

export default function InGamePage() {
  const { t } = useTranslation()
  const { id: gameId } = useParams()
  const location = useLocation()
  const game = GAMES[gameId]

  const searchParams = useMemo(
    () => new URLSearchParams(location.search || ''),
    [location.search]
  )

  const sessionIdFromUrl = searchParams.get('s') || ''

  const sessionStorageKey = `boardu:${gameId}:currentSession`

  const [sessionId] = useState(() => {
    if (sessionIdFromUrl) {
      return sessionIdFromUrl
    }

    try {
      const stored = sessionStorage.getItem(sessionStorageKey)
      if (stored) {
        return stored
      }
    } catch {
      /* istanbul ignore next */
    }

    return generateShortId()
  })

  useEffect(() => {
    if (sessionIdFromUrl && sessionIdFromUrl === sessionId) {
      try {
        sessionStorage.setItem(sessionStorageKey, sessionId)
      } catch {
        /* istanbul ignore next */
      }

      // Clean URL to just '/' to hide game path
      window.history.replaceState({}, '', '/')
    }
  }, [sessionId, sessionIdFromUrl, sessionStorageKey])

  useEffect(() => {
    return () => {}
  }, [])

  const creatorKey = useMemo(
    () => `${gameId}:${sessionId}:creator`,
    [gameId, sessionId]
  )

  const hostKey = useMemo(
    () => `${gameId}:${sessionId}:isHost`,
    [gameId, sessionId]
  )

  const [isHostLocal, setIsHostLocal] = useState(false)

  // Load host status from storage
  useEffect(() => {
    const loadHostStatus = async () => {
      try {
        const isHost = (await storage.getItem(hostKey)) === '1'
        setIsHostLocal(isHost)
      } catch {
        setIsHostLocal(false)
      }
    }
    loadHostStatus()
  }, [hostKey])

  const [startSession] = useMutation(game.mutations.startSession)
  const [cancelEmptySession] = useMutation(CANCEL_EMPTY_SESSION_MUTATION, {
    onError: () => undefined,
  })

  useEffect(() => {
    if (!sessionIdFromUrl && sessionId) {
      startSession({ variables: { gameKey: gameId, sessionId } })
        .catch((e) => console.error('startSession error:', e))
        .finally(async () => {
          try {
            await storage.setItem(creatorKey, '1')
            sessionStorage.setItem(sessionStorageKey, sessionId)
          } catch {
            /* istanbul ignore next */
          }
        })
    }
  }, [
    sessionId,
    sessionIdFromUrl,
    startSession,
    creatorKey,
    gameId,
    sessionStorageKey,
  ])

  const storageKey = useMemo(
    () => `${gameId}:${sessionId}:playerId`,
    [gameId, sessionId]
  )

  const [justJoined, setJustJoined] = useState(false)

  const {
    name,
    setName,
    start: joinStart,
    submitting: joining,
    errorText,
    resetError,
    playerId: myPlayerId,
    playerToken,
  } = useSessionJoin({
    mutationDocument: game.mutations.joinSession,
    variablesBase: { sessionId },
    storageKey,
    getMakeHost: async () => {
      /* istanbul ignore if */
      if (typeof window === 'undefined') {
        return false
      }
      return (await storage.getItem(creatorKey)) === '1'
    },
    errorToFriendly: (error, code) => {
      if (code === 'NAME_TAKEN') {
        return t('nameTaken')
      }
      return (error && error.message) || t('unknownError')
    },
    onCompleted: async (data) => {
      const isHostResult = data && data.joinSession && data.joinSession.isHost

      /* istanbul ignore else */
      if (isHostResult) {
        try {
          await storage.setItem(hostKey, '1')
          setIsHostLocal(true)
        } catch {
          /* istanbul ignore next */
        }
      }

      setJustJoined(true)
      setTimeout(() => setJustJoined(false), 5000)
    },
  })

  const { data: playersData } = useQuery(game.queries.sessionPlayers, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 1500, // Fast updates for lobby
    fetchPolicy: 'cache-and-network',
  })

  const players = useMemo(
    () => (playersData && playersData.sessionPlayers) || [],
    [playersData]
  )

  const { data: statusData } = useQuery(game.queries.sessionStatus, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 1500, // Fast game state updates
    fetchPolicy: 'cache-and-network',
  })

  let sessionStatus = 'LOBBY'
  if (statusData && statusData.sessionById && statusData.sessionById.status) {
    sessionStatus = statusData.sessionById.status
  }

  const winner =
    statusData && statusData.sessionById ? statusData.sessionById.winner : null

  const me = players.find((p) => p.id === myPlayerId)
  const isHostFromServer = !!(me && me.isHost)

  const isHost = isHostFromServer || isHostLocal

  // Exit confirmation dialog for lobby (when player has joined)
  const {
    confirmExitOpen,
    leaving,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
  } = useGameExit({
    sessionId,
    playerId: myPlayerId,
    playerToken,
    gameId,
  })

  // Handle back from name input screen (before joining)
  const handleBackFromNameInput = async () => {
    // Cancel the empty session if we created it
    await cancelEmptySession({ variables: { sessionId } })
    // Clean up storage
    try {
      await storage.removeItem(creatorKey)
      sessionStorage.removeItem(sessionStorageKey)
    } catch {
      /* ignore */
    }
    navigate(routes.home())
  }

  // Choose the right back handler based on whether we've joined
  const handleBack = myPlayerId ? handleRequestExit : handleBackFromNameInput

  // Player detection: check if player still exists in session
  // If session finished: navigate home instead of reload
  useEffect(() => {
    if (justJoined) return
    if (!myPlayerId) return

    // If session is finished/cancelled and players are cleaned up
    if (
      (sessionStatus === 'FINISHED' || sessionStatus === 'CANCELLED') &&
      players.length === 0
    ) {
      // Navigate to home instead of reload (prevents lobby redirect)
      const cleanup = async () => {
        try {
          await storage.removeItem(storageKey)
          await storage.removeItem(hostKey)
          await storage.removeItem(creatorKey)
          sessionStorage.removeItem(sessionStorageKey)
        } catch {
          /* ignore */
        }
        navigate(routes.home())
      }
      cleanup()
      return
    }

    // Normal player detection (during active game)
    if (players.length > 0) {
      const playerExists = players.some((p) => p.id === myPlayerId)
      if (!playerExists) {
        const cleanup = async () => {
          try {
            await storage.removeItem(storageKey)
            await storage.removeItem(hostKey)
          } catch {
            /* ignore */
          }
          window.location.reload()
        }
        cleanup()
      }
    }
  }, [
    myPlayerId,
    players,
    storageKey,
    hostKey,
    creatorKey,
    sessionStorageKey,
    justJoined,
    sessionStatus,
  ])

  const shareUrl = useMemo(() => {
    /* istanbul ignore if */
    if (!gameId || !sessionId) {
      return ''
    }

    // Use VERCEL_URL in production, fallback to window.location.origin in development
    const baseUrl =
      typeof window !== 'undefined' &&
      window.location.hostname.includes('vercel.app')
        ? `https://${window.location.hostname}`
        : window.location.origin

    return `${baseUrl}${routes.inGame({
      id: gameId,
    })}?s=${encodeURIComponent(sessionId)}`
  }, [gameId, sessionId])

  const isInLobby = sessionStatus === 'LOBBY'
  const isInGame = sessionStatus === 'IN_ROUND' || sessionStatus === 'FINISHED'

  // Dynamic info content based on whether player has joined
  const infoContentText = myPlayerId
    ? t('startGameInfo') // Lobby (már csatlakozott)
    : t('enterNameInfo') // Név beírás képernyő

  if (isInGame) {
    return (
      <Box>
        <game.Component
          sessionId={sessionId}
          playerId={myPlayerId}
          playerToken={playerToken}
          players={players}
          sessionStatus={sessionStatus}
          winner={winner}
          isHost={isHost}
        />
      </Box>
    )
  }

  return (
    <>
      <GameTopSection
        metaTitle={t(game.title)}
        showInfo
        infoContent={infoContentText}
        onBack={handleBack}
      >
        <Box>
          {!myPlayerId && (
            <GameJoinPanel
              title={t(game.title)}
              name={name}
              setName={setName}
              onSubmit={joinStart}
              joining={joining}
              errorText={errorText}
              resetError={resetError}
            />
          )}

          {myPlayerId && isInLobby && game.LobbyComponent && (
            <game.LobbyComponent
              title={t(game.title)}
              payload={shareUrl}
              sessionId={sessionId}
              players={players}
              numberOfPlayers={players.length}
              isHost={isHost}
              playerId={myPlayerId}
              playerToken={playerToken}
            />
          )}
        </Box>
      </GameTopSection>
      <ConfirmDialog
        open={confirmExitOpen}
        onClose={handleCancelExit}
        title={t('exit')}
        message={t('confirmExitQuestion')}
        primaryButton={{
          label: t('exit'),
          onClick: handleConfirmExit,
          disabled: leaving,
        }}
        secondaryButton={{
          label: t('cancel'),
          onClick: handleCancelExit,
        }}
      />
    </>
  )
}
