/**
 * CONFIRM DIALOG - MEGERŐSÍTŐ DIALÓGUS WRAPPER
 * =============================================
 *
 * Ez egy ÁLTALÁNOS megerősítő dialógus komponens.
 * Használata: kilépés megerősítés, szavazat törlés, stb.
 *
 * HASZNÁLAT:
 * ==========
 * - VotingDialogs használja (kilépés megerősítés, eliminálva dialógus)
 * - ImpostorGameInGame használja (kilépés megerősítés, impostor left)
 * - Más komponensek is használhatják (újrafelhasználható)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől):
 * - open: Dialógus megnyitva van-e?
 *   Forrás: Parent komponens → useState → itt
 * - onClose: Callback a dialógus bezárásakor (backdrop vagy ESC)
 *   Forrás: Parent komponens → handleClose → itt
 * - title: Dialógus címe (pl. "Exit", "Eliminated")
 *   Forrás: Parent komponens → t('exit') → i18n → itt
 * - message: Dialógus üzenet (pl. "Are you sure you want to exit?")
 *   Forrás: Parent komponens → t('confirmExitQuestion') → i18n → itt
 * - primaryButton: Elsődleges gomb konfig { label, onClick, disabled }
 *   Forrás: Parent komponens → { label: t('exit'), onClick: handleConfirmExit } → itt
 * - secondaryButton (optional): Másodlagos gomb konfig { label, onClick, disabled }
 *   Forrás: Parent komponens → { label: t('cancel'), onClick: handleCancelExit } → itt
 * - closeOnBackdrop (optional): Bezárható-e backdrop-ra kattintással? (default: true)
 *   Forrás: Parent komponens (override) → itt
 * - disableEscape (optional): Letiltva van-e az ESC billentyű? (default: false)
 *   Forrás: Parent komponens (override) → itt
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: DIALÓGUS MEGNYITÁSA
 * ----------------------------
 * 1. Parent komponens open={true} prop-pal rendereli
 * 2. UI renderelése:
 *    - Dialog overlay (háttér dimmelése)
 *    - Title (Typography h4) - ha title prop létezik
 *    - Message (Typography body1)
 *    - Primary button (Button)
 *    - Secondary button (Button) - ha secondaryButton prop létezik
 *
 * FLOW 2: PRIMARY BUTTON MEGNYOMÁSA (pl. "Exit")
 * -----------------------------------------------
 * 1. User megnyomja a primary gombot
 *    → onClick → primaryButton.onClick()
 * 2. Parent komponens callback hívódik:
 *    → handleConfirmExit() vagy handleEliminatedDialogClose() stb.
 * 3. Parent komponens végrehajtja az akciót (pl. leaveSession mutation)
 * 4. Parent komponens bezárja a dialógust: setOpen(false)
 *
 * FLOW 3: SECONDARY BUTTON MEGNYOMÁSA (pl. "Cancel")
 * ---------------------------------------------------
 * 1. User megnyomja a secondary gombot
 *    → onClick → secondaryButton.onClick()
 * 2. Parent komponens callback hívódik:
 *    → handleCancelExit() stb.
 * 3. Parent komponens bezárja a dialógust: setOpen(false)
 *
 * FLOW 4: BACKDROP KATTINTÁS (ha closeOnBackdrop === true)
 * ---------------------------------------------------------
 * 1. User kattint a dialóguson kívülre (backdrop)
 *    → Dialog onClose → onClose()
 * 2. Parent komponens callback hívódik:
 *    → handleCancelExit() vagy handleClose() stb.
 * 3. Parent komponens bezárja a dialógust: setOpen(false)
 *
 * FLOW 5: ESC BILLENTYŰ (ha disableEscape === false)
 * ---------------------------------------------------
 * 1. User megnyomja az ESC billentyűt
 *    → Dialog onClose → onClose()
 * 2. Ugyanaz történik, mint a FLOW 4 (backdrop kattintás)
 *
 * HASZNÁLATI PÉLDÁK:
 * ==================
 *
 * 1. KILÉPÉS MEGERŐSÍTÉS (exit confirmation):
 *    - closeOnBackdrop: true (default)
 *    - disableEscape: false (default)
 *    - primaryButton: "Exit"
 *    - secondaryButton: "Cancel"
 *
 * 2. ELIMINÁLVA DIALÓGUS (eliminated notification):
 *    - closeOnBackdrop: false (nem lehet backdrop-pal bezárni)
 *    - disableEscape: true (nem lehet ESC-vel bezárni)
 *    - primaryButton: "Back to Home"
 *    - secondaryButton: null (nincs mégse gomb)
 *
 * 3. IMPOSTOR LEFT DIALÓGUS (impostor left notification):
 *    - closeOnBackdrop: false
 *    - disableEscape: true
 *    - primaryButton: "Back to Home"
 *    - secondaryButton: null
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * ConfirmDialog (megerősítő dialógus wrapper)
 * └─ Dialog (alap dialógus komponens)
 *    ├─ Title (Typography h4) - ha title prop létezik
 *    ├─ Message (Typography body1)
 *    └─ Gombok container (Box)
 *       ├─ Primary button (Button)
 *       │  ├─ label: primaryButton.label
 *       │  ├─ onClick: primaryButton.onClick
 *       │  └─ disabled: primaryButton.disabled
 *       └─ Secondary button (Button) - ha secondaryButton létezik
 *          ├─ label: secondaryButton.label
 *          ├─ onClick: secondaryButton.onClick
 *          ├─ variant: "text" (szöveges gomb)
 *          └─ disabled: secondaryButton.disabled
 *
 * STATE MANAGEMENT:
 * =================
 * - Nincs local state (presentational component)
 * - Összes state: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * Parent komponens (VotingDialogs, ImpostorGameInGame) → ConfirmDialog → Dialog
 *
 * @component
 */

import React from 'react'

import { Box, Typography } from '@mui/material'

import Dialog from 'src/components/Dialog'
import Button from 'src/ui/Button/Button'

export default function ConfirmDialog({
  open,
  onClose,
  title,
  message,
  primaryButton,
  secondaryButton,
  closeOnBackdrop = true,
  disableEscape = false,
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeOnBackdropClick={closeOnBackdrop}
      disableEscapeKeyDown={disableEscape}
      labelledBy="confirm-dialog-title"
      describedBy="confirm-dialog-desc"
    >
      {title && (
        <Typography
          id="confirm-dialog-title"
          variant="h4"
          align="center"
          sx={{ mb: 2, fontWeight: 600 }}
        >
          {title}
        </Typography>
      )}
      <Typography id="confirm-dialog-desc" variant="body1" align="center">
        {message}
      </Typography>
      <Box
        sx={{
          mt: 3,
          display: 'flex',
          gap: 2,
          justifyContent: 'center',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Button
          onClick={primaryButton.onClick}
          disabled={primaryButton.disabled}
        >
          {primaryButton.label}
        </Button>
        {secondaryButton && (
          <Button
            onClick={secondaryButton.onClick}
            variant="text"
            disabled={secondaryButton.disabled}
          >
            {secondaryButton.label}
          </Button>
        )}
      </Box>
    </Dialog>
  )
}
