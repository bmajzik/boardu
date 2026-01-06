/**
 * HOME PAGE - FŐ KEZDŐLAP
 * ========================
 *
 * Ez az alkalmazás kezdőlapja, ahol a user kiválaszthatja a játékot.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Játékok listájának megjelenítése (GameSelection)
 * 2. Játék kiválasztása → navigálás GamePage-re
 * 3. Nézet váltás (kártya nézet ↔ lista nézet)
 * 4. Beállítások megnyitása (Settings dialog)
 * 5. Meglévő játékhoz csatlakozás (Join Game dialog - link beillesztése)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * KONSTANSOK:
 * - GAMES: Játékok listája (src/games.js)
 *   Tartalmaz: { impostor: { title, description, icon, ... }, drawing: {...}, ... }
 *
 * LOCAL STATE (useState):
 * - filtered: Boolean - Melyik nézet látszik? (kártya vagy lista)
 *   Forrás: useState(false) - alapból kártya nézet
 * - settingsOpen: Boolean - Settings dialógus látszik-e?
 *   Forrás: useState(false)
 * - joinDialogOpen: Boolean - Join Game dialógus látszik-e?
 *   Forrás: useState(false)
 * - isWeb: Boolean - Web böngészőből jön-e a felhasználó?
 *   Forrás: isWebBrowser() utility function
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
 * 1. User megnyitja az alkalmazást (/)
 * 2. HomePage renderelődik
 * 3. GameSelection komponens megjeleníti a játékok listáját
 *    - Alapból: kártya nézet (filtered = false)
 *    - GAMES objektumból rendereli a játékokat
 * 4. ButtonBar gombok megjelennek:
 *    - Felső: "Games" cím + Filter toggle gomb
 *    - Alsó: "Join Game" gomb + Settings gomb
 *
 * FLOW 2: JÁTÉK KIVÁLASZTÁSA
 * ---------------------------
 * 1. User rákattint egy játék kártyára (pl. "Impostor")
 *    → GameSelection komponens → navigate(routes.game({ id: 'impostor' }))
 * 2. Navigálás GamePage-re: /impostor
 * 3. GamePage renderelődik (lásd GamePage.jsx dokumentáció)
 * 4. User megnyomja a "Create Game" gombot
 * 5. Navigálás InGamePage-re (lásd InGamePage.jsx dokumentáció)
 *
 * FLOW 3: NÉZET VÁLTÁS (Filter Toggle)
 * -------------------------------------
 * 1. User megnyomja a felső jobb sarokban lévő filter gombot
 *    → toggleFilter() hívódik
 * 2. State frissül: setFiltered(!filtered)
 * 3. Re-render:
 *    - filtered = false → Kártya nézet (CardIcon)
 *    - filtered = true → Lista nézet (ViewStreamIcon)
 * 4. GameSelection komponens megkapja a filtered prop-ot
 *    → Átváltás kártya/lista nézetre
 *
 * FLOW 4: BEÁLLÍTÁSOK MEGNYITÁSA
 * -------------------------------
 * 1. User megnyomja az alsó jobb sarokban lévő Settings gombot (fogaskerék ikon)
 *    → setSettingsOpen(true)
 * 2. SettingsCard dialógus megnyílik
 *    - Nyelv választás (English / Magyar)
 *    - Dark mode toggle
 *    - Verzió információ
 * 3. User bezárja a dialógust:
 *    → onClose callback → setSettingsOpen(false)
 *
 * FLOW 5: MEGLÉVŐ JÁTÉKHOZ CSATLAKOZÁS (Join Game)
 * -------------------------------------------------
 * 1. User megnyomja az alsó bal sarokban lévő "Join Game" gombot
 *    → setJoinDialogOpen(true)
 * 2. JoinGameDialog megnyílik
 *    - Input mező: meghívó link beillesztése
 *    - Példa: https://boardu.app/impostor?s=abc123
 * 3. User beilleszti a linket és megnyomja a "Join" gombot
 *    → JoinGameDialog parse-olja a linket
 *    → navigate(routes.inGame({ id: 'impostor' })) + ?s=abc123 query param
 * 4. InGamePage betöltődik a sessionId-vel (lásd InGamePage.jsx FLOW 3)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * HomePage (főoldal)
 * ├─ Metadata (SEO: title, description)
 * ├─ ButtonBar (felső)
 * │  ├─ left: "Games" cím (Typography)
 * │  └─ right: Filter toggle gomb (CardIcon / ViewStreamIcon)
 * ├─ GameSelection (játékok listája)
 * │  └─ filtered prop alapján: kártya vagy lista nézet
 * ├─ ButtonBar (alsó)
 * │  ├─ left: "Join Game" gomb
 * │  └─ right: Settings gomb (SettingsIcon)
 * ├─ SettingsCard (dialógus - settingsOpen alapján)
 * │  ├─ Nyelv választás
 * │  ├─ Dark mode
 * │  └─ Verzió info
 * └─ JoinGameDialog (dialógus - joinDialogOpen alapján)
 *    ├─ Link input mező
 *    └─ Join gomb
 *
 * STATE MANAGEMENT:
 * =================
 * - filtered: Local state (useState) - nézet váltás
 * - settingsOpen: Local state (useState) - Settings dialógus
 * - joinDialogOpen: Local state (useState) - Join Game dialógus
 * - GAMES: Statikus konstans (src/games.js)
 * - i18n fordítások: react-i18next (locales/*.json)
 *
 * NAVIGÁCIÓ:
 * ==========
 * - Játék kiválasztása: navigate(routes.game({ id })) → /impostor
 * - Join Game: navigate(routes.inGame({ id })) + ?s=sessionId → /impostor?s=abc123
 *
 * @component
 */

import React, { useState } from 'react'

import SettingsIcon from '@mui/icons-material/Settings'
import ViewStreamIcon from '@mui/icons-material/ViewStream'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { Metadata } from '@redwoodjs/web'

import ButtonBar from 'src/components/ButtonBar/ButtonBar'
import DownloadAppMessage from 'src/components/DownloadAppMessage'
import GameSelection from 'src/components/GameSelection'
import JoinGameDialog from 'src/components/JoinGameDialog/JoinGameDialog'
import SettingsCard from 'src/components/SettingsCard/SettingsCard'
import Button from 'src/ui/Button/Button'
import CardIcon from 'src/ui/CardIcon/CardIcon'
import { isWebBrowser } from 'src/utils/isPlatform/isPlatform'

export default function HomePage() {
  const [filtered, setFiltered] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [joinDialogOpen, setJoinDialogOpen] = useState(false)
  const toggleFilter = () => setFiltered((v) => !v)

  const { t } = useTranslation()
  const isWeb = isWebBrowser()

  const FilterIcon = filtered ? CardIcon : ViewStreamIcon

  return (
    <>
      <Metadata title="Home" description="Home page" />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'space-between',
        }}
      >
        <ButtonBar
          left={<Typography variant="h1">{t('games')}</Typography>}
          right={
            <Button
              type="icon"
              aria-label={t('toggleFilter')}
              onClick={toggleFilter}
              icon={<FilterIcon />}
            />
          }
        />
        <GameSelection filtered={filtered} />
        <ButtonBar
          left={
            <Button
              onClick={() => !isWeb && setJoinDialogOpen(true)}
              disabled={isWeb}
              sx={{
                opacity: isWeb ? 0.5 : 1,
                cursor: isWeb ? 'not-allowed' : 'pointer',
              }}
            >
              {t('joinGame')}
            </Button>
          }
          right={
            <Button
              type="icon"
              aria-label={t('openSettings')}
              onClick={() => setSettingsOpen(true)}
              icon={<SettingsIcon />}
            />
          }
        />
      </Box>
      <SettingsCard
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <JoinGameDialog
        open={joinDialogOpen}
        onClose={() => setJoinDialogOpen(false)}
      />
      {/* Download App Message - Web böngészős játékosoknak */}
      {isWeb && <DownloadAppMessage forceShow={true} />}
    </>
  )
}
