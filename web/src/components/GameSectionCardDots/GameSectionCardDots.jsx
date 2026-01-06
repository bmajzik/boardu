import React from 'react'

import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

export default function GameSectionCardDots({
  count = 0,
  active = 0,
  onSelect,
  size = 8,
  spacing = 8,
  sx,
}) {
  const handleSelect = (e) => onSelect?.(Number(e.currentTarget.dataset.index))

  const { t } = useTranslation()

  return (
    <Box
      role="tablist"
      aria-label={t('pagination')}
      sx={{
        display: 'flex',
        justifyContent: 'center',
        gap: `${spacing}px`,
        mt: '15px',
        ...sx,
      }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const isActive = i === active
        return (
          <Box
            key={i}
            component="button"
            type="button"
            role="tab"
            aria-label={`${i + 1}`}
            aria-current={isActive ? 'true' : undefined}
            data-index={i}
            onClick={handleSelect}
            sx={{
              appearance: 'none',
              border: 0,
              p: 0,
              m: 0,
              background: 'none',
              width: size,
              height: size,
              borderRadius: '50%',
              bgcolor: isActive ? 'text.primary' : 'text.secondary',
              opacity: isActive ? 1 : 0.4,
              cursor: 'pointer',
            }}
          />
        )
      })}
    </Box>
  )
}
