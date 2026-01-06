import React from 'react'

import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { Box, Typography, Chip, CircularProgress } from '@mui/material'
import { useTranslation } from 'react-i18next'

import Button from 'src/ui/Button/Button'

/**
 * VOTING HEADER KOMPONENS
 * ========================
 *
 * Ez a komponens kezeli a szavazási képernyő felső részét:
 * - Cím megjelenítése
 * - Státusz chip (szavazat leadva jelző)
 * - Instrukció szöveg (válassz játékost / várj másokra)
 *
 * KÉT ÁLLAPOT LÉTEZIK:
 * ====================
 *
 * 1. MÉG NEM SZAVAZOTT:
 *    - "Válassz játékost a szavazáshoz" szöveg
 *
 * 2. MÁR SZAVAZOTT:
 *    - Zöld "Szavazat leadva" chip Check ikon-nal
 *
 * @param {string} title - A képernyő címe (pl. "Szavazás")
 * @param {boolean} hasSubmittedVote - Leadta-e már a szavazatát
 */
export function VotingHeader({ title, hasSubmittedVote }) {
  const { t } = useTranslation()

  return (
    <Box sx={{ px: 3, pt: 4 }}>
      {/* Cím (pl. "Szavazás") */}
      <Typography variant="h1" align="center" sx={{ mb: 2 }}>
        {title}
      </Typography>

      {/* Státusz chip vagy instrukció */}
      <Box sx={{ mb: 3, mt: 4, textAlign: 'center' }}>
        {hasSubmittedVote ? (
          // Szavazat leadva - Zöld chip check icon-nal
          <Chip
            icon={<CheckCircleIcon />}
            label={t('voteSubmitted')}
            color="success"
            sx={{ mb: 1 }}
          />
        ) : (
          // Még nem szavazott - Instrukció szöveg
          <Typography variant="h4" sx={{ mt: 1 }}>
            {t('selectPlayerToVote')}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

/**
 * VOTING BUTTON KOMPONENS
 * ========================
 *
 * Ez a komponens kezeli a szavazási képernyő alsó részét:
 * - Szavazás gomb (vagy loading spinner)
 * - "Várakozás másokra..." szöveg
 *
 * FONTOS: Ez a komponens a játékos lista UTÁN kerül renderelésre!
 *
 * @param {boolean} hasSubmittedVote - Leadta-e már a szavazatát
 * @param {boolean} votingLoading - Folyamatban van-e a szavazás leadása
 * @param {string} selectedPlayerId - A kiválasztott játékos ID-ja (null ha nincs)
 * @param {string} currentRoundId - Az aktuális kör ID-ja (null ha nincs aktív kör)
 * @param {Function} onVoteSubmit - Callback a szavazás gomb megnyomásakor
 */
export function VotingButton({
  hasSubmittedVote,
  votingLoading,
  selectedPlayerId,
  currentRoundId,
  onVoteSubmit,
}) {
  const { t } = useTranslation()

  return (
    <Box
      sx={{
        mt: '36px',
        mb: 'clamp(56px, 25vh, 130px)', // Responsive bottom margin
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {!hasSubmittedVote ? (
        // MÉG NEM SZAVAZOTT - Szavazás gomb
        <Button
          onClick={onVoteSubmit}
          // Disabled ha:
          // - Nincs kiválasztott játékos
          // - Éppen loading van (szavazás folyamatban)
          // - Nincs aktív kör
          disabled={!selectedPlayerId || votingLoading || !currentRoundId}
        >
          {/* Loading állapotban spinner, egyébként "Szavazás" szöveg */}
          {votingLoading ? <CircularProgress size={20} /> : t('vote')}
        </Button>
      ) : (
        // MÁR SZAVAZOTT - Várakozás szöveg
        <Typography variant="body1" sx={{ textAlign: 'center' }}>
          {t('waitingForOthersToVote')}
        </Typography>
      )}
    </Box>
  )
}
