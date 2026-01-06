import React from 'react'

import { Stack, Typography } from '@mui/material'

import GameCard from 'src/components/GameCard'

export default function GameSectionList({
  items = [],
  onOpenGame,
  disabled = false,
}) {
  const handleClick = (it) => () => {
    // Disabled: nem lehet kattintani
    if (disabled) return
    // Coming soon: nem lehet kattintani
    if (it?.comingSoon) return
    if (!it?.id) return
    onOpenGame?.(it)
  }

  const getCursor = (it) => {
    if (disabled) return 'not-allowed'
    if (it?.comingSoon) return 'default'
    if (it?.id) return 'pointer'
    return 'default'
  }

  return (
    <Stack spacing={4}>
      {items.map((it, index) => (
        <GameCard
          key={it.id}
          compact
          comingSoon={it.comingSoon}
          onClick={handleClick(it)}
          role="button"
          tabIndex={disabled || it?.comingSoon ? -1 : 0}
          sx={{
            cursor: getCursor(it),
            animation: 'fadeIn 0.25s ease-out forwards',
            animationDelay: `${index * 0.04}s`,
            opacity: 0,
            pointerEvents: disabled || it?.comingSoon ? 'none' : 'auto',
            '@keyframes fadeIn': {
              to: {
                opacity: disabled ? 0.5 : 1,
              },
            },
          }}
        >
          <Typography variant="body1" sx={{ ml: '27px' }}>
            {it.title}
          </Typography>
        </GameCard>
      ))}
    </Stack>
  )
}
