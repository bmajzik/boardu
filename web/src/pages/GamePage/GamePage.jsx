/**
 * GAME PAGE - JÁTÉK RÉSZLETEK OLDAL
 * ==================================
 *
 * Ez az oldal megjeleníti egy adott játék részletes leírását,
 * és lehetőséget ad új játék (session) létrehozására.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Játék leírásának megjelenítése (title, description)
 * 2. "Create Game" gomb → új session létrehozása
 * 3. Navigálás InGamePage-re a létrehozott session-nel
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * URL PARAMÉTEREK (RedwoodJS Router):
 * - id: Játék típusa (/impostor, /drawing, stb.)
 *   Forrás: URL path (/impostor) → useParams() → id
 *
 * KONSTANSOK:
 * - GAMES: Játékok listája (src/games.js)
 *   Tartalmaz: { impostor: { title, description, icon, ... }, drawing: {...}, ... }
 * - currentGame: Az aktuális játék objektum
 *   Forrás: GAMES[id] (pl. GAMES['impostor'])
 *
 * LOCAL STATE (useRef):
 * - sessionId: Előre generált session ID (új játékhoz)
 *   Forrás: useRef(generateShortId()) - egyszer generálódik, nem változik
 *   Miért useRef? Nem kell re-render, csak egy konstans érték kell
 *
 * GRAPHQL MUTATIONS:
 * - startSession: Új session létrehozása
 *   Input: gameKey (pl. 'impostor'), sessionId (generált ID)
 *   Output: success status
 *   Mutation név: START_SESSION_FROM_GAME_PAGE_MUTATION
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → src/locales/en.json / hu.json
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: OLDAL BETÖLTŐDIK
 * -------------------------
 * 1. User a HomePage-en rákattint egy játék kártyára (pl. "Impostor")
 *    → GameSelection komponens → navigate(routes.game({ id: 'impostor' }))
 * 2. Navigálás: / → /impostor
 * 3. GamePage renderelődik
 *    - useParams() → id = 'impostor'
 *    - GAMES['impostor'] → currentGame objektum
 * 4. sessionId generálása:
 *    - generateShortId() → pl. 'abc123' (random 6 karakter)
 *    - useRef-ben tárolva (nem változik re-render-kor)
 * 5. UI megjelenítése:
 *    - GameTopSection: Back gomb + Info gomb
 *    - Játék címe: "Impostor" (h1)
 *    - Játék leírása: "Find the impostor..." (h5)
 *    - GameBottomSection: "Create Game" gomb
 *
 * FLOW 2: "CREATE GAME" GOMB MEGNYOMÁSA
 * --------------------------------------
 * 1. User megnyomja a "Create Game" gombot
 *    → handleStart() hívódik
 * 2. startSession mutation hívása:
 *    Input: { gameKey: 'impostor', sessionId: 'abc123' }
 * 3. Server új session-t hoz létre:
 *    - Session ID: 'abc123'
 *    - Game type: 'impostor'
 *    - Status: 'LOBBY' (kezdeti állapot)
 *    - Players: [] (még nincs játékos)
 * 4. Mutation válasz: success vagy error
 * 5. onCompleted callback hívódik (success vagy error esetén is):
 *    - url generálása: `/impostor?s=abc123`
 *    - navigate(url) → InGamePage betöltődik
 * 6. InGamePage FLOW 1 kezdődik (lásd InGamePage.jsx dokumentáció)
 *    - sessionIdFromUrl = 'abc123'
 *    - Session storage-ba mentés
 *    - URL tisztítás (?s= param eltávolítása)
 *    - Lobby megjelenítése (név bekérése)
 *
 * MIÉRT BOTH onCompleted ÉS onError NAVIGÁL?
 * ===========================================
 * - onCompleted: Ha a mutation sikeres (session létrehozva)
 * - onError: Ha a mutation hibás (pl. network error, server error)
 *   → Mindkét esetben navigálunk InGamePage-re, mert:
 *     - Ha már létezik a session (race condition), nem probléma
 *     - InGamePage úgyis újra startSession-t hív (lásd InGamePage.jsx useEffect)
 *     - Ez biztosítja, hogy a session mindenképpen létezik
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GamePage (játék részletek + session létrehozás)
 * ├─ GameTopSection (header + back/info gombok)
 * │  ├─ Metadata (SEO: title, description)
 * │  ├─ Back gomb (navigate home)
 * │  └─ Info gomb (játék szabályok)
 * ├─ Játék címe (Typography h1)
 * ├─ Játék leírása (Typography h5)
 * └─ GameBottomSection ("Create Game" gomb)
 *    ├─ handleStart callback
 *    └─ loading state (gomb disabled mutation közben)
 *
 * STATE MANAGEMENT:
 * =================
 * - sessionId: useRef (egyszer generált, nem változik)
 * - creatingGame: useMutation loading state (gomb disabled/enabled)
 * - currentGame: Konstans (GAMES[id] lookup)
 * - i18n fordítások: react-i18next (locales/*.json)
 *
 * NAVIGÁCIÓ:
 * ==========
 * - Érkezés: HomePage → navigate(routes.game({ id: 'impostor' })) → /impostor
 * - Távozás: "Create Game" → navigate(url) → /impostor?s=abc123 → InGamePage
 * - Back gomb: navigate(routes.home()) → / (HomePage)
 *
 * @component
 */

import React, { useRef } from 'react'

import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { useParams, navigate, routes } from '@redwoodjs/router'
import { useMutation } from '@redwoodjs/web'

import GameBottomSection from 'src/components/GameBottomSection'
import GameTopSection from 'src/components/GameTopSection'
import { GAMES } from 'src/games'
import { START_SESSION_FROM_GAME_PAGE_MUTATION } from 'src/graphql'
import { generateShortId } from 'src/utils/randomId/randomId'

export default function GamePage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const currentGame = GAMES[id]

  const sessionIdRef = useRef(generateShortId())
  const sessionId = sessionIdRef.current

  const [startSession, { loading: creatingGame }] = useMutation(
    START_SESSION_FROM_GAME_PAGE_MUTATION,
    {
      onCompleted: () => {
        const url = `${routes.inGame({ id })}?s=${encodeURIComponent(sessionId)}`
        navigate(url)
      },
      onError: () => {
        const url = `${routes.inGame({ id })}?s=${encodeURIComponent(sessionId)}`
        navigate(url)
      },
    }
  )

  const handleStart = () => {
    startSession({ variables: { gameKey: id, sessionId } })
  }

  return (
    <GameTopSection
      metaTitle={t(currentGame?.title)}
      showInfo
      infoContent={t('createGameInfo')}
    >
      <Typography variant="h1" align="center" sx={{ mb: 4 }}>
        {t(currentGame.title)}
      </Typography>
      <Typography variant="h5" align="left" sx={{ mb: 2 }}>
        {t(currentGame.description)}
      </Typography>
      <GameBottomSection
        onStart={handleStart}
        startLabel={t('createGame')}
        loading={creatingGame}
      />
    </GameTopSection>
  )
}
