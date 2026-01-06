/**
 * GAME JOIN PANEL - NÉV BEÍRÁSA ÉS CSATLAKOZÁS
 * ==============================================
 *
 * Ez a komponens a NÉV BEÍRÁSA UI-t kezeli a lobby-ban.
 * Megjelenik amikor a játékos még nem csatlakozott a session-höz.
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől: InGamePage.jsx → GameJoinPanel):
 * - title: Játék címe (pl. "Impostor")
 *   Forrás: InGamePage → t(game.title) → i18n → itt
 * - name: Aktuális név input érték
 *   Forrás: InGamePage → useSessionJoin → name state → itt
 * - setName: State setter a név módosításához
 *   Forrás: InGamePage → useSessionJoin → setName → itt
 * - onSubmit: Callback a form submit-kor (join gomb megnyomása)
 *   Forrás: InGamePage → useSessionJoin → joinStart → itt
 * - joining: Loading state (join mutation folyamatban van-e)
 *   Forrás: InGamePage → useSessionJoin → submitting → itt
 * - errorText: Hibaüzenet (pl. "Name is already taken")
 *   Forrás: InGamePage → useSessionJoin → errorText → itt
 * - resetError: Callback a hiba törlésére
 *   Forrás: InGamePage → useSessionJoin → resetError → itt
 *
 * I18N (internationalization):
 * - t(): Fordítási függvény (useTranslation hook)
 *   Forrás: react-i18next → locales/*.json
 *   Használat: "inGameNameQuestion", "inGameName", "startGame", "qrCodeInfo"
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: KOMPONENS BETÖLTŐDIK
 * -----------------------------
 * 1. InGamePage rendereli ezt a komponenst
 *    - Feltétel: !myPlayerId (még nincs playerId)
 * 2. Props átadása (title, name, setName, stb.)
 * 3. UI renderelése:
 *    - Játék címe (Typography h1)
 *    - "What is your name?" kérdés (Typography h4)
 *    - Név input mező (TextField)
 *    - "Join Game" gomb (GameBottomSection)
 *    - Info szöveg: "QR code for sharing" (Typography body2)
 *
 * FLOW 2: NÉV BEÍRÁSA
 * --------------------
 * 1. User beír egy nevet: "Alice"
 *    → onChange → handleChange()
 * 2. handleChange() hívja:
 *    a) setName(e.target.value) → név state frissül
 *    b) resetError() (ha van errorText) → hiba törlése
 * 3. Re-render: input value frissül
 * 4. "Join Game" gomb enabled (name.trim() nem üres)
 *
 * FLOW 3: "JOIN GAME" GOMB MEGNYOMÁSA
 * ------------------------------------
 * 1. User megnyomja a "Join Game" gombot
 *    → form onSubmit → handleSubmit()
 * 2. handleSubmit() hívja:
 *    a) e.preventDefault() (megakadályozza a form default submit-et)
 *    b) onSubmit() → joinStart() (useSessionJoin hook)
 * 3. joinStart() (InGamePage → useSessionJoin):
 *    a) joining = true (loading state)
 *    b) joinSession mutation hívása:
 *       Input: { sessionId, name: "Alice", makeHost: (creator === '1') }
 * 4. Mutation válasz:
 *    SUCCESS:
 *      a) playerId, playerToken mentése storage-ba
 *      b) isHost mentése storage-ba (ha true)
 *      c) InGamePage re-render: GameJoinPanel eltűnik → LobbyComponent megjelenik
 *    ERROR (pl. név már foglalt):
 *      a) errorText = "Name is already taken"
 *      b) joining = false
 *      c) Re-render: hiba megjelenik a TextField alatt
 *
 * FLOW 4: HIBA KEZELÉSE (név már foglalt)
 * ----------------------------------------
 * 1. Server válasz: Error (code: 'NAME_TAKEN')
 * 2. useSessionJoin hook:
 *    a) errorToFriendly() → "Name is already taken" (i18n fordítás)
 *    b) errorText state frissül
 * 3. Re-render:
 *    a) TextField error={true} (piros border)
 *    b) Hibaüzenet megjelenik (Typography color="error")
 * 4. User módosítja a nevet:
 *    → handleChange() → resetError() → errorText = null
 * 5. Re-render: hiba eltűnik, TextField normál border
 *
 * FLOW 5: INPUT FOCUS (hiba törlése)
 * -----------------------------------
 * 1. User kattint az input mezőre
 *    → onFocus → handleFocus()
 * 2. handleFocus() hívja:
 *    → resetError() → errorText = null
 * 3. Re-render: hiba eltűnik
 *
 * VALIDÁCIÓ:
 * ==========
 * - "Join Game" gomb disabled ha:
 *   1. joining === true (mutation folyamatban)
 *   2. name.trim() === '' (üres vagy csak whitespace)
 * - TextField disabled ha:
 *   1. joining === true (mutation folyamatban)
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GameJoinPanel (név beírása + csatlakozás)
 * ├─ Játék címe (Typography h1)
 * ├─ Kérdés (Typography h4): "What is your name?"
 * ├─ Form (onSubmit: handleSubmit)
 * │  └─ TextField (név input)
 * │     ├─ value: name state
 * │     ├─ onChange: handleChange (név frissítése + hiba törlése)
 * │     ├─ onFocus: handleFocus (hiba törlése)
 * │     ├─ disabled: joining state
 * │     └─ error: !!errorText (piros border ha van hiba)
 * ├─ Hibaüzenet (Typography color="error") - ha errorText létezik
 * └─ GameBottomSection ("Join Game" gomb)
 *    ├─ onStart: handleSubmit
 *    ├─ startLabel: "Start Game" (i18n)
 *    ├─ infoText: "QR code for sharing" (i18n)
 *    └─ disabled: joining || !name.trim()
 *
 * STATE MANAGEMENT:
 * =================
 * - name: InGamePage → useSessionJoin → local state
 * - joining: InGamePage → useSessionJoin → useMutation loading
 * - errorText: InGamePage → useSessionJoin → local state
 * - Összes többi: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * useSessionJoin hook → InGamePage → GameJoinPanel
 *
 * @component
 */

import React from 'react'

import { Box, TextField, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import GameBottomSection from 'src/components/GameBottomSection'

export default function GameJoinPanel({
  title,
  name,
  setName,
  onSubmit,
  joining,
  errorText,
  resetError,
}) {
  const { t } = useTranslation()

  const handleSubmit = (e) => {
    e?.preventDefault?.()
    onSubmit?.()
  }

  const handleFocus = () => resetError?.()

  const handleChange = (e) => {
    setName(e.target.value)
    if (errorText) resetError?.()
  }

  return (
    <Box
      sx={{
        minHeight: 'calc(var(--vh, 1vh) * 100)',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box>
        <Typography variant="h1" align="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ mb: 4 }}>
          {t('inGameNameQuestion')}
        </Typography>
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label={t('inGameName')}
            value={name}
            onChange={handleChange}
            onFocus={handleFocus}
            disabled={joining}
            error={!!errorText}
            helperText={errorText}
          />
        </form>
      </Box>
      <Box sx={{ mt: 'auto' }}>
        <GameBottomSection
          onStart={handleSubmit}
          startLabel={t('startGame')}
          infoText={t('qrCodeInfo')}
          disabled={joining || !name.trim()}
        />
      </Box>
    </Box>
  )
}
