import React from 'react'

import { Box, Typography } from '@mui/material'

import GameCard from 'src/components/GameCard'
import GameSectionCardDots from 'src/components/GameSectionCardDots'
import { useSwipeCarousel } from 'src/hooks/useSwipeCarousel'

import { SwipeContainer, OverscrollEmoji } from './GameSectionCard.styles'

export default function GameSectionCard({
  items = [],
  onOpenGame,
  disabled = false,
}) {
  const GAP = 32
  const slides = items.length ? items : [{ id: '', title: '' }]

  const {
    idx,
    goTo,
    slideW,
    containerProps,
    trackStyle,
    overscrollBeyond,
    overscrollSide,
    lastDragDistanceRef,
  } = useSwipeCarousel({
    length: slides.length,
    gap: GAP,
    thresholdRatio: 0.2,
    minThreshold: 60,
    duration: 260,
    visibilityMargin: 1.5,
  })

  const handleClick = (game) => () => {
    // Disabled: nem lehet kattintani
    if (disabled) return

    // Coming soon: nem lehet kattintani
    if (game?.comingSoon) return

    // Ignore click if it was actually a drag (movement > 10px)
    if (lastDragDistanceRef.current > 10) {
      lastDragDistanceRef.current = 0
      return
    }
    if (!game?.id) return
    onOpenGame?.(game)
  }

  const getCursor = (game) => {
    if (disabled) return 'not-allowed'
    if (game?.comingSoon) return 'default'
    if (game?.id) return 'pointer'
    return 'default'
  }

  return (
    <>
      <SwipeContainer {...containerProps}>
        <Box sx={trackStyle}>
          {slides.map((game, i) => (
            <Box
              key={game.id ?? i}
              sx={{
                flex: '0 0 auto',
                width: slideW || '100%',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <GameCard
                onClick={handleClick(game)}
                role="button"
                tabIndex={disabled || game?.comingSoon ? -1 : 0}
                comingSoon={game.comingSoon}
                sx={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  maxHeight: '500px',
                  cursor: getCursor(game),
                  opacity: disabled ? 0.5 : 1,
                  pointerEvents: disabled || game?.comingSoon ? 'none' : 'auto',
                }}
              >
                <Typography variant="h2" sx={{ textAlign: 'center' }}>
                  {game.title}
                </Typography>
              </GameCard>
            </Box>
          ))}
        </Box>
        {overscrollBeyond && (
          <OverscrollEmoji
            component="span"
            role="img"
            aria-label="easterEgg"
            overscrollSide={overscrollSide}
          >
            🙄
          </OverscrollEmoji>
        )}
      </SwipeContainer>
      <GameSectionCardDots count={slides.length} active={idx} onSelect={goTo} />
    </>
  )
}
