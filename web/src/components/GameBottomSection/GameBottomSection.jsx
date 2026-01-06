/**
 * GAME BOTTOM SECTION - GOMB + INFO SZÖVEG LAYOUT
 * ================================================
 *
 * Ez egy ÁLTALÁNOS (game-agnostic) layout komponens gomb + info szöveghez.
 * Használata: lobby-ban "Start Game" gomb, join panel-ben "Join" gomb, stb.
 *
 * HASZNÁLAT:
 * ==========
 * - GameSessionLobby használja ("Start Game" gomb)
 * - GameJoinPanel használja ("Join" gomb)
 * - GamePage használja ("Create Game" gomb)
 * - Más oldalak is használhatják (újrafelhasználható)
 *
 * ADATFORRÁSOK (honnan jönnek az értékek):
 * =========================================
 *
 * PROPS (parent komponenstől):
 * - onStart: Callback a gomb megnyomásakor
 *   Forrás: Parent komponens → handleStart/handleSubmit/handleStartGame → itt
 * - startLabel: Gomb szöveg (pl. "Start Game", "Join", "Create Game")
 *   Forrás: Parent komponens → t('startGame') vagy t('join') → i18n → itt
 * - infoText (optional): Info szöveg a gomb alatt
 *   Forrás: Parent komponens → t('qrCodeInfo') vagy t('minPlayers') → i18n → itt
 * - disabled: Gomb disabled state
 *   Forrás: Parent komponens → validáció (pl. numberOfPlayers < 3) → itt
 * - loading (optional): Loading state (default: false)
 *   Forrás: Parent komponens → useMutation loading → itt
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: KOMPONENS RENDERELÉSE (ENABLED GOMB)
 * ---------------------------------------------
 * 1. Parent komponens rendereli ezt a komponenst
 * 2. Props átadása (onStart, startLabel, infoText, disabled, loading)
 * 3. UI renderelése:
 *    - Button:
 *      - Label: startLabel (pl. "Start Game")
 *      - Disabled: disabled || loading
 *      - onClick: onStart
 *    - Info szöveg (Typography body2) - ha infoText létezik
 *
 * FLOW 2: GOMB MEGNYOMÁSA
 * ------------------------
 * 1. User megnyomja a gombot
 *    → onClick → onStart()
 * 2. onStart callback hívódik:
 *    → Parent komponens → handleStart/handleSubmit/handleStartGame
 * 3. Mutation/akció végrehajtása:
 *    - loading = true (loading spinner megjelenik a gombon)
 *    - Gomb disabled (nem lehet újra megnyomni)
 * 4. Mutation válasz:
 *    - loading = false
 *    - Parent komponens re-render (új UI megjelenítése)
 *
 * FLOW 3: DISABLED GOMB (pl. < 3 játékos)
 * ----------------------------------------
 * 1. Parent komponens rendereli disabled={true} prop-pal
 * 2. UI renderelése:
 *    - Button disabled (szürke, nem kattintható)
 *    - Info szöveg: "Minimum 3 players required" (vagy más info)
 * 3. User nem tud rákattintani (disabled state)
 *
 * FLOW 4: LOADING STATE (mutation folyamatban)
 * ---------------------------------------------
 * 1. Parent komponens rendereli loading={true} prop-pal
 * 2. UI renderelése:
 *    - Button disabled (nem kattintható)
 *    - Button label: CircularProgress spinner (20px)
 *    - Info szöveg: változatlan
 * 3. User nem tud rákattintani (disabled state)
 * 4. Mutation befejeződik:
 *    - loading = false
 *    - Button label: startLabel (vissza az eredeti szöveghez)
 *
 * RESPONSIVE BOTTOM MARGIN:
 * =========================
 * - mb: clamp(56px, 25vh, 160px)
 *   - Minimum: 56px (kis képernyők)
 *   - Preferált: 25vh (viewport height %)
 *   - Maximum: 160px (nagy képernyők)
 * - Miért? Mobil optimalizáció - elég hely a gomb alatt
 *
 * KOMPONENS ARCHITEKTÚRA:
 * =======================
 *
 * GameBottomSection (gomb + info layout)
 * ├─ Button (fő akció gomb)
 * │  ├─ onClick: onStart callback
 * │  ├─ disabled: disabled || loading
 * │  └─ children: loading ? CircularProgress : startLabel
 * └─ Info szöveg (Typography body2) - ha infoText létezik
 *    └─ infoText (pl. "Minimum 3 players required")
 *
 * STATE MANAGEMENT:
 * =================
 * - Nincs local state (presentational component)
 * - Összes state: Props (parent komponensekből)
 *
 * PROP FLOW (teljes útvonal):
 * ===========================
 * Parent komponens (GameSessionLobby/GameJoinPanel/GamePage) → GameBottomSection
 *
 * @component
 */

import React from 'react'

import { Box, CircularProgress, Typography } from '@mui/material'

import Button from 'src/ui/Button/Button'

export default function GameBottomSection({
  onStart,
  startLabel,
  infoText,
  disabled,
  loading = false,
}) {
  return (
    <Box
      sx={{
        mt: 'auto',
        mb: 'clamp(56px, 25vh, 160px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
      }}
    >
      <Button onClick={onStart} disabled={disabled || loading}>
        {loading ? <CircularProgress size={20} /> : startLabel}
      </Button>
      {infoText ? (
        <Typography variant="body2" sx={{ mt: '12px' }}>
          {infoText}
        </Typography>
      ) : null}
    </Box>
  )
}
