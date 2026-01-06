import React, { useState } from 'react'

import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import {
  containerSx,
  getWordSx,
  overlaySx,
  hintTextSx,
} from './RevealableWord.styles'

/**
 * REVEALABLE WORD KOMPONENS
 * =========================
 *
 * Egy szót jelenít meg blur effekttel, amit a felhasználó tap/click-kel tud felfedni.
 *
 * FUNKCIÓK:
 * =========
 * - Kezdetben a szó el van takarva (blur + overlay)
 * - Tap/click-re felfedődik
 * - Újabb tap/click-re újra eltakarható
 * - Keyboard support: Enter/Space billentyűvel is aktiválható
 * - Screen reader friendly: aria-label és aria-pressed
 *
 * @param {string} word - A megjelenítendő szó
 * @param {object} sx - MUI sx prop a Typography-hoz
 */

// ========== COMPONENT ==========
export default function RevealableWord({ word, sx }) {
  const { t } = useTranslation()
  const [isRevealed, setIsRevealed] = useState(false)

  const handleToggleReveal = () => {
    setIsRevealed((prev) => !prev)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleToggleReveal()
    }
  }

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={handleToggleReveal}
      onKeyDown={handleKeyDown}
      aria-label={
        isRevealed
          ? t('receivedWord') + ': ' + word
          : t('tapToReveal') + ' ' + t('receivedWord')
      }
      aria-pressed={isRevealed}
      sx={containerSx}
    >
      {/* A szó maga */}
      <Typography variant="h2" sx={[getWordSx(isRevealed), sx]}>
        {word}
      </Typography>

      {/* Overlay hint amikor el van takarva */}
      {!isRevealed && (
        <Box sx={overlaySx}>
          <Typography variant="body1" sx={hintTextSx}>
            {t('tapToReveal')}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
