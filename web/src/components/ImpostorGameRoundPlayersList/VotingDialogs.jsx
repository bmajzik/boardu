import React from 'react'

import { Snackbar, Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'

import ConfirmDialog from 'src/components/ConfirmDialog'
import VotingResultDialog from 'src/components/VotingResultDialog'

/**
 * VOTING DIALOGS KOMPONENS
 * =========================
 *
 * Ez a komponens összefogja az összes dialógust és snackbar-t a szavazási képernyőn.
 * Három fő dialógus van:
 *
 * 1. KILÉPÉS MEGERŐSÍTÉS (Exit Confirm Dialog)
 *    - Megjelenik amikor a felhasználó ki szeretne lépni a játékból
 *    - "Biztosan ki akarsz lépni?" üzenettel
 *
 * 2. SZAVAZÁSI EREDMÉNY DIALÓGUS (Voting Result Dialog)
 *    - Megjelenik amikor a szavazás befejeződött
 *    - Mutatja ki lett eliminálva, impostor volt-e, szavazatok, stb.
 *    - Vagy döntetlen esetén jelzi, hogy új szavazás következik
 *
 * 3. ELIMINÁLVA DIALÓGUS (Eliminated Dialog)
 *    - Megjelenik amikor a felhasználó lett eliminálva
 *    - "Kiszavaztak" üzenettel
 *    - Visszavisz a főoldalra
 *
 * 4. GYŐZTES SNACKBAR (Winner Snackbar)
 *    - Megjelenik a szavazási eredmény dialógus alatt, ha vége a játéknak
 *    - Jelzi melyik csapat nyert (CREW vagy IMPOSTOR)
 *    - Zöld ha crew, piros ha impostor
 *
 * @param {boolean} confirmExitOpen - Megnyitva van-e a kilépés megerősítés dialógus
 * @param {boolean} leaving - Folyamatban van-e a kilépés
 * @param {Function} onCancelExit - Callback a mégse gomb megnyomásakor (kilépés dialog)
 * @param {Function} onConfirmExit - Callback a kilépés megerősítésekor
 * @param {boolean} showVotingResult - Megnyitva van-e a szavazási eredmény dialógus
 * @param {Object} votingResult - A szavazási eredmény adatai (vagy null)
 * @param {Function} onVotingResultClose - Callback az eredmény dialógus bezárásakor
 * @param {boolean} showEliminatedDialog - Megnyitva van-e az eliminálva dialógus
 * @param {Function} onEliminatedDialogClose - Callback az eliminálva dialógus bezárásakor
 * @param {boolean} showWinnerSnackbar - Megjelenik-e a győztes snackbar
 * @param {string} winner - A győztes csapat ('CREW' vagy 'IMPOSTOR' vagy null)
 */
export default function VotingDialogs({
  confirmExitOpen,
  leaving,
  onCancelExit,
  onConfirmExit,
  showVotingResult,
  votingResult,
  onVotingResultClose,
  showEliminatedDialog,
  onEliminatedDialogClose,
  showWinnerSnackbar,
  winner,
}) {
  const { t } = useTranslation()

  /**
   * Győztes üzenet generálása
   * @returns {string|null} A győztes csapat üzenete vagy null
   */
  const getWinnerMessage = () => {
    if (winner === 'CREW') return t('crewWins')
    if (winner === 'IMPOSTOR') return t('impostorWins')
    return null
  }

  return (
    <>
      {/* ============================================
          1. KILÉPÉS MEGERŐSÍTÉS DIALÓGUS
          ============================================ */}
      <ConfirmDialog
        open={confirmExitOpen}
        onClose={onCancelExit}
        title={t('exit')}
        message={t('confirmExitQuestion')}
        primaryButton={{
          label: t('exit'),
          onClick: onConfirmExit,
          disabled: leaving, // Disabled ha éppen folyamatban van a kilépés
        }}
        secondaryButton={{
          label: t('cancel'),
          onClick: onCancelExit,
        }}
      />

      {/* ============================================
          2. SZAVAZÁSI EREDMÉNY DIALÓGUS
          ============================================

          Ez a dialógus mutatja:
          - Ki lett eliminálva
          - Impostor volt-e
          - Szavazati eredményeket
          - Vége van-e a játéknak
          - Ki nyerte a játékot
          - Vagy döntetlent jelzi
      */}
      {showVotingResult && votingResult && (
        <VotingResultDialog
          open={true}
          onClose={onVotingResultClose}
          result={votingResult}
        />
      )}

      {/* ============================================
          3. ELIMINÁLVA DIALÓGUS
          ============================================

          Ez a dialógus jelenik meg amikor TE lettél eliminálva.
          Nem lehet bezárni backdrop-ra kattintással vagy ESC-vel,
          csak a "Vissza a főoldalra" gombbal.
      */}
      <ConfirmDialog
        open={showEliminatedDialog}
        onClose={onEliminatedDialogClose}
        closeOnBackdrop={false} // Nem lehet backdrop-ra kattintással bezárni
        disableEscape={true} // Nem lehet ESC-vel bezárni
        title={t('youWereEliminated')}
        message={t('youWereEliminatedMessage')}
        primaryButton={{
          label: t('backToHome'),
          onClick: onEliminatedDialogClose,
        }}
      />

      {/* ============================================
          4. GYŐZTES SNACKBAR
          ============================================

          Ez a snackbar jelenik meg a szavazási eredmény alatt,
          ha vége van a játéknak. Jelzi melyik csapat nyert.

          Színek:
          - Zöld (success) ha CREW nyert
          - Piros (error) ha IMPOSTOR nyert
      */}
      <Snackbar
        open={showWinnerSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ mt: 8 }} // Margó felülről (hogy a dialógus alatt legyen)
      >
        <Alert
          severity={winner === 'CREW' ? 'success' : 'error'}
          variant="filled"
          icon={false} // Nincs ikon
          sx={{
            fontSize: '1rem',
            fontWeight: 600,
            color: '#fff', // Fehér szöveg
          }}
        >
          {getWinnerMessage()}
        </Alert>
      </Snackbar>
    </>
  )
}
