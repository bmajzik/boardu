import React from 'react'

import CloseIcon from '@mui/icons-material/Close'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import ButtonBar from 'src/components/ButtonBar/ButtonBar'
import ConfirmDialog from 'src/components/ConfirmDialog'
import GameCard from 'src/components/GameCard'
import RevealableWord from 'src/components/RevealableWord'
import { useGameExit } from 'src/hooks'
import Button from 'src/ui/Button/Button'

import { useGameStatus } from './hooks'

/**
 * IMPOSTOR GAME IN-GAME KOMPONENS
 * =================================
 *
 * Ez a főkomponens kezeli a játék közbeni képernyőt az Impostor játékban.
 * A játékos itt látja a szavát (crew szó vagy "IMPOSTOR"), és innen indíthatja a szavazást.
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: ImpostorGame.jsx):
 * - word: A játékos szava (crew szó vagy "IMPOSTOR")
 * - title: Képernyő címe (i18n fordítás)
 * - onRoundEnd: Callback függvény a szavazás indításához
 * - sessionId: Session ID (URL paraméterből → ImpostorGame → itt)
 * - playerId: Player ID (localStorage → ImpostorGame → itt)
 * - playerToken: Player token (localStorage → ImpostorGame → itt)
 *
 * CUSTOM HOOKS (lokálisan):
 * - useGameExit: Kilépés kezelése (GraphQL mutation: leaveSession)
 *   → confirmExitOpen, leaving, handleRequestExit, handleCancelExit, handleConfirmExit
 * - useGameStatus: Játék státusz lekérdezése (GraphQL subscription: SESSION_UPDATED)
 *   → impostorLeftBanner (boolean), shouldDisableRoundEnd (boolean)
 *
 * GRAPHQL (useGameStatus hook-on belül):
 * - SESSION_UPDATED subscription: Real-time session változások
 *   → Impostor kilépett-e?
 *   → Van-e épp szavazás/eredmény nézés?
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Megjelenít egy szót a játékosnak (crew szó vagy "IMPOSTOR")
 * 2. "Kör vége" gomb a szavazás indításához
 * 3. Kilépés kezelése (exit confirmation dialógus)
 * 4. "Impostor Left" banner megjelenítése (ha az impostor kilép)
 * 5. Gomb disabled logika (szavazás alatt, eredmények nézése közben)
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * JÁTÉK INDULÁSA:
 * 1. Parent (ImpostorGame) meghívja ezt a komponenst
 *    - word prop: "Alma" vagy "IMPOSTOR"
 *    - title prop: "A te szavad"
 * 2. useGameStatus hook lekérdezi a session állapotát (GraphQL subscription)
 *    - Impostor kilépett? → impostorLeftBanner = true
 *    - Van szavazás? → shouldDisableRoundEnd = true
 * 3. Komponens renderelődik:
 *    - Banner (ha impostor kilépett)
 *    - GameCard (szó megjelenítése nagy betűvel)
 *    - "Kör vége" gomb (enabled/disabled az állapottól függően)
 *    - "Kilépés" gomb (jobbra lent)
 *
 * USER AKCIÓ - "KÖR VÉGE" GOMB:
 * 1. User megnyomja a "Kör vége" gombot
 *    → onRoundEnd() callback hívódik
 * 2. Parent (ImpostorGame) kezeli:
 *    → setShowVotingList(true)
 *    → Átváltás ImpostorGameRoundPlayersList komponensre
 * 3. Szavazási képernyő jelenik meg
 *
 * USER AKCIÓ - "KILÉPÉS" GOMB:
 * 1. User megnyomja a "Kilépés" gombot (Close icon)
 *    → handleRequestExit() hívódik (useGameExit hook)
 * 2. Megerősítő dialógus megnyílik
 *    → "Biztosan ki akarsz lépni?"
 * 3. User megerősíti:
 *    → handleConfirmExit() hívódik
 *    → GraphQL mutation: leaveSession(sessionId, playerId, token)
 *    → Siker esetén: redirect home page-re (navigate(routes.home()))
 *
 * REAL-TIME FRISSÍTÉSEK (GraphQL Subscription):
 * 1. Impostor kilép:
 *    → SESSION_UPDATED subscription értesít
 *    → impostorLeftBanner = true
 *    → Banner megjelenik: "Az impostor kilépett"
 * 2. Valaki elkezd szavazni:
 *    → shouldDisableRoundEnd = true
 *    → "Kör vége" gomb letiltva (amíg szavazás folyik)
 * 3. Szavazás véget ér:
 *    → shouldDisableRoundEnd = false
 *    → "Kör vége" gomb újra engedélyezve
 *
 * "KÖR VÉGE" GOMB LOGIKA (shouldDisableRoundEnd):
 * ================================================
 * A gomb ENGEDÉLYEZETT, ha:
 * - A játékos IN_ROUND státuszban van
 * - Senki sem nézi az eredményeket (votingComplete = false)
 * - ÉS nincs aktív szavazás
 *
 * A gomb LETILTVA, ha:
 * - A játékos már elindított egy szavazást (VOTING státusz)
 * - Más játékosok épp az eredményeket nézik
 * - ÉS van aktív szavazás (shouldDisableRoundEnd = true)
 *
 * Ez lehetővé teszi, hogy több játékos egyszerre kezdhessen szavazni,
 * de megakadályozza, hogy új kör induljon, amíg mások az eredményeket nézik.
 *
 * PROPS:
 * ======
 * @param {string} word - A játékos által kapott szó (crew szó vagy "IMPOSTOR")
 *    Forrás: Parent (ImpostorGame) → GraphQL query (GET_CURRENT_ROUND_QUERY)
 * @param {string} title - A képernyő címe (pl. "A te szavad")
 *    Forrás: Parent (ImpostorGame) → i18n translation
 * @param {Function} onRoundEnd - Callback amikor a játékos megnyomja a "Kör vége" gombot
 *    Forrás: Parent (ImpostorGame) → setShowVotingList(true)
 * @param {string} sessionId - A session azonosítója
 *    Forrás: URL param → Parent (ImpostorGame) → itt
 * @param {string} playerId - A jelenlegi játékos azonosítója
 *    Forrás: localStorage → Parent (ImpostorGame) → itt
 * @param {string} playerToken - A jelenlegi játékos token-je (auth)
 *    Forrás: localStorage → Parent (ImpostorGame) → itt
 *
 * @component
 */
export default function ImpostorGameInGame({
  word,
  title,
  onRoundEnd,
  sessionId,
  playerId,
  playerToken,
}) {
  const { t } = useTranslation()

  // ============================================
  // KILÉPÉS KEZELÉSE (useGameExit hook)
  // ============================================

  const {
    confirmExitOpen,
    leaving,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
    handleDirectExit,
  } = useGameExit({ sessionId, playerId, playerToken })

  // ============================================
  // JÁTÉK STÁTUSZ (useGameStatus hook)
  // ============================================

  const { impostorLeftBanner, shouldDisableRoundEnd } = useGameStatus(
    sessionId,
    playerId
  )

  // ============================================
  // RENDER
  // ============================================

  return (
    <Box
      sx={{
        height: 'calc(var(--vh, 1vh) * 100)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Felső navigációs sáv (Close gomb) */}
      <ButtonBar
        left={null}
        right={
          <Button
            type="icon"
            aria-label={t('close')}
            color="primary"
            onClick={handleRequestExit}
            icon={<CloseIcon />}
          />
        }
      />

      {/* Fő tartalom terület */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          mt: 1.25,
          position: 'relative',
          overflow: 'auto',
        }}
      >
        {/* ============================================
            CÍM ÉS SZÓ MEGJELENÍTÉSE
            ============================================ */}
        <Box sx={{ px: 3, pt: 3 }}>
          <Typography variant="h1" align="center" sx={{ mb: '32px' }}>
            {title}
          </Typography>
        </Box>

        <Box sx={{ flex: '1 1 0%', display: 'flex', px: 3 }}>
          <GameCard
            role="button"
            aria-label={t('receivedWord')}
            sx={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RevealableWord word={word} />
          </GameCard>
        </Box>

        {/* ============================================
            "KÖR VÉGE" GOMB
            ============================================ */}
        <Box
          sx={{
            mt: '36px',
            mb: 'clamp(56px, 25vh, 131px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Button onClick={onRoundEnd} disabled={shouldDisableRoundEnd}>
            {t('roundEnd')}
          </Button>
        </Box>
      </Box>

      {/* ============================================
          DIALÓGUSOK
          ============================================ */}

      {/* "Impostor Left" banner - Akkor jelenik meg, ha az impostor kilépett */}
      <ConfirmDialog
        open={impostorLeftBanner}
        onClose={() => {}}
        closeOnBackdrop={false}
        disableEscape={true}
        title={t('impostorLeftTitle')}
        message={t('impostorLeftMessage')}
        primaryButton={{
          label: t('backToHome'),
          onClick: handleDirectExit,
        }}
      />

      {/* Exit confirmation dialog - Akkor jelenik meg, ha a játékos ki akar lépni */}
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
    </Box>
  )
}
