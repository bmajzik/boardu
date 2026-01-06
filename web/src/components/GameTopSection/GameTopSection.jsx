/**
 * GAME TOP SECTION - JÁTÉK OLDAL HEADER LAYOUT
 * =============================================
 *
 * Ez egy ÁLTALÁNOS LAYOUT komponens játék oldalakhoz.
 * Tartalmazza a back/info gombokat, metadata-t, és a tartalom wrapper-t.
 *
 * HASZNÁLAT:
 * ==========
 * - GamePage használja (játék részletek oldal)
 * - InGamePage használja (lobby oldal)
 * - Más játék oldalak is használhatják (újrafelhasználható)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: GamePage vagy InGamePage):
 * - metaTitle: SEO title (browser tab cím)
 *   Forrás: GamePage/InGamePage → t(game.title) → i18n → itt
 * - showInfo: Info gomb megjelenítése (default: true)
 *   Forrás: GamePage/InGamePage (opcionális override)
 * - infoContent: Info dialógus tartalma (játék szabályok, info)
 *   Forrás: GamePage/InGamePage → t('createGameInfo') vagy t('startGameInfo') → i18n → itt
 * - onBack: Back gomb callback (default: navigate home)
 *   Forrás: GamePage/InGamePage → handleBack vagy default
 * - children: Tartalom (GameJoinPanel, LobbyComponent, stb.)
 *   Forrás: GamePage/InGamePage → JSX children → itt
 *
 * LOCAL STATE (useState):
 * - infoOpen: Info dialógus megnyitva van-e?
 *   Forrás: useState(false) - alapból zárva
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → locales/*.json
 *   Használat: "back", "info", "close"
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: KOMPONENS BETÖLTŐDIK
 * -----------------------------
 * 1. GamePage vagy InGamePage rendereli ezt a komponenst
 * 2. Props átadása (metaTitle, showInfo, infoContent, children)
 * 3. UI renderelése:
 *    - Metadata (SEO: browser tab cím)
 *    - ButtonBar (felső navigáció):
 *      - Left: Back gomb (ArrowBackIosNewIcon)
 *      - Right: Info gomb (InfoOutlinedIcon) - ha showInfo === true
 *    - Content area (Box):
 *      - children renderelése (GameJoinPanel, LobbyComponent, stb.)
 *    - Info Dialog (Dialog komponens) - ha showInfo && infoContent
 *
 * FLOW 2: BACK GOMB MEGNYOMÁSA
 * -----------------------------
 * 1. User megnyomja a back gombot (bal felső sarok)
 *    → onClick → onBack()
 * 2. onBack callback hívódik:
 *    DEFAULT:
 *      → navigate(routes.home()) - vissza a főoldalra
 *    CUSTOM (InGamePage esetén):
 *      → handleBack() (InGamePage-ben definiált)
 *      → leaveSession mutation + storage cleanup
 *      → navigate(routes.home())
 *
 * FLOW 3: INFO GOMB MEGNYOMÁSA
 * -----------------------------
 * 1. User megnyomja az info gombot (jobb felső sarok)
 *    → onClick → setInfoOpen(true)
 * 2. State frissül: infoOpen = true
 * 3. Re-render: Info Dialog megnyílik
 *    - Tartalom: infoContent (játék szabályok vagy info)
 *    - "Close" gomb (bottom center)
 *
 * FLOW 4: INFO DIALOG BEZÁRÁSA
 * -----------------------------
 * 1. User megnyomja a "Close" gombot
 *    → onClick → setInfoOpen(false)
 * 2. State frissül: infoOpen = false
 * 3. Re-render: Info Dialog bezáródik
 *
 * ALTERNATÍV: Backdrop kattintás
 * 1. User kattint a dialóguson kívülre
 *    → onClose → setInfoOpen(false)
 * 2. Ugyanaz történik, mint a "Close" gomb esetén
 *
 * METADATA (SEO):
 * ===============
 * - Browser tab cím: metaTitle
 * - Description: "Game-page" (statikus)
 * - Használat: RedwoodJS Metadata komponens
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GameTopSection (általános layout)
 * ├─ Metadata (SEO: title, description)
 * ├─ ButtonBar (felső navigáció)
 * │  ├─ left: Back gomb (ArrowBackIosNewIcon)
 * │  │  └─ onClick: onBack (default: navigate home)
 * │  └─ right: Info gomb (InfoOutlinedIcon) - ha showInfo
 * │     └─ onClick: setInfoOpen(true)
 * ├─ Content Box (tartalom wrapper)
 * │  └─ children (GameJoinPanel, LobbyComponent, stb.)
 * └─ Info Dialog (Dialog komponens) - ha showInfo && infoContent
 *    ├─ infoContent (Typography body1)
 *    └─ "Close" gomb (bottom center)
 *       └─ onClick: setInfoOpen(false)
 *
 * STATE MANAGEMENT:
 * =================
 * - infoOpen: Local state (useState) - dialógus megnyitva/zárva
 * - Összes többi: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * GamePage/InGamePage → GameTopSection → children (GameJoinPanel, LobbyComponent, stb.)
 *
 * @component
 */

import React, { useState } from 'react'

import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { navigate, routes } from '@redwoodjs/router'
import { Metadata } from '@redwoodjs/web'

import ButtonBar from 'src/components/ButtonBar/ButtonBar'
import Dialog from 'src/components/Dialog'
import Button from 'src/ui/Button/Button'

export default function GameTopSection({
  metaTitle,
  showInfo = true,
  infoContent,
  onBack = () => navigate(routes.home()),
  children,
}) {
  const { t } = useTranslation()
  const [infoOpen, setInfoOpen] = useState(false)

  return (
    <>
      <Metadata title={metaTitle} description="Game-page" />
      <ButtonBar
        left={
          <Button
            type="icon"
            aria-label={t('back')}
            onClick={onBack}
            icon={<ArrowBackIosNewIcon />}
          />
        }
        right={
          showInfo ? (
            <Button
              type="icon"
              aria-label={t('info')}
              color="primary"
              onClick={() => setInfoOpen(true)}
              icon={<InfoOutlinedIcon />}
            />
          ) : null
        }
      />
      <Box
        sx={{
          mt: 2,
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 'calc(var(--vh, 1vh) * 100)',
        }}
      >
        {children}
      </Box>
      {showInfo && infoContent ? (
        <Dialog
          open={infoOpen}
          onClose={() => setInfoOpen(false)}
          labelledBy="info-title"
          describedBy="info-desc"
        >
          <Typography id="info-desc" variant="body1">
            {infoContent}
          </Typography>
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
            <Button onClick={() => setInfoOpen(false)}>{t('close')}</Button>
          </Box>
        </Dialog>
      ) : null}
    </>
  )
}
