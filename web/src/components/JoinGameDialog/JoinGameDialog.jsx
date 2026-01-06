import React from 'react'

import { Box, TextField, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import Dialog from 'src/components/Dialog'
import Button from 'src/ui/Button/Button'

import { useGameJoin } from './hooks'

/**
 * JOIN GAME DIALOG KOMPONENS
 * ===========================
 *
 * Ez a komponens megjeleníti a "Csatlakozás játékhoz" dialógust.
 *
 * FUNKCIÓK:
 * - 6 karakteres game code input (A-Z0-9)
 * - Valós idejű validáció
 * - Session ellenőrzés (létezik-e, lobby státuszban van-e)
 * - Error handling (game not found, already started, stb.)
 * - Automatikus navigáció sikeres csatlakozáskor
 *
 * REFAKTORÁLÁS:
 * =============
 * A komponens refaktorálva lett:
 * - useGameJoin hook: Összes validációs és query logika
 * - Minden UI JSX ebben a komponensben marad (egyszerűbb, átláthatóbb)
 *
 * FLOW:
 * =====
 * 1. User megnyitja a dialógust
 * 2. Beír egy 6 karakteres kódot (automatikusan uppercase, csak A-Z0-9)
 * 3. Megnyomja a "Join" gombot
 * 4. Hook validálja a session-t:
 *    - Ha hiba → error message jelenik meg
 *    - Ha OK → automatikus navigáció az InGame oldalra
 * 5. Dialog bezárásakor minden state reset-elődik
 *
 * @param {boolean} open - Megnyitva van-e a dialógus
 * @param {Function} onClose - Callback a dialógus bezárásakor
 */
export default function JoinGameDialog({ open, onClose }) {
  const { t } = useTranslation()

  // ============================================
  // GAME JOIN HOOK (LOGIKA)
  // ============================================

  const {
    gameCode,
    error,
    joining,
    handleCodeChange,
    handleJoin,
    handleFocus,
    handleReset,
  } = useGameJoin(onClose)

  // ============================================
  // EVENT HANDLERS (UI SPECIFIKUS)
  // ============================================

  /**
   * Dialog bezárása
   *
   * - Reset-eli az összes state-et (hook-ban)
   * - Meghívja az onClose callback-et
   */
  const handleClose = () => {
    handleReset()
    onClose()
  }

  /**
   * Form submit kezelése
   *
   * - Megakadályozza az alapértelmezett form submit-et
   * - Meghívja a handleJoin hook függvényt
   */
  const handleSubmit = (e) => {
    e?.preventDefault()
    handleJoin()
  }

  // ============================================
  // RENDER
  // ============================================

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      labelledBy="join-dialog-title"
      describedBy="join-dialog-desc"
    >
      {/* ============================================
          CÍM ÉS LEÍRÁS
          ============================================ */}
      <Typography
        id="join-dialog-title"
        variant="h4"
        align="center"
        sx={{ mb: 3, fontWeight: 600 }}
      >
        {t('joinGame')}
      </Typography>

      <Typography
        id="join-dialog-desc"
        variant="body1"
        align="center"
        sx={{ mb: 3 }}
      >
        {t('enterGameCodeDesc')}
      </Typography>

      {/* ============================================
          FORM
          ============================================ */}
      <form onSubmit={handleSubmit}>
        {/* Game Code Input */}
        <TextField
          fullWidth
          label={t('gameCode')}
          value={gameCode}
          onChange={handleCodeChange}
          onFocus={handleFocus}
          disabled={joining}
          error={!!error}
          helperText={error}
          placeholder="A1B2C3"
          inputProps={{
            maxLength: 6,
            style: {
              textAlign: 'center',
              fontSize: '24px',
              letterSpacing: '4px',
            },
          }}
          sx={{ mb: 3 }}
        />

        {/* Action Buttons */}
        <Box
          sx={{
            display: 'flex',
            gap: 2,
            justifyContent: 'center',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {/* Join Button */}
          <Button onClick={handleJoin} disabled={joining || !gameCode.trim()}>
            {t('join')}
          </Button>

          {/* Cancel Button */}
          <Button onClick={handleClose} variant="text" disabled={joining}>
            {t('cancel')}
          </Button>
        </Box>
      </form>
    </Dialog>
  )
}
