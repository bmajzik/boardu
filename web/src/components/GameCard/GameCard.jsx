import React from 'react'

import { Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import {
  StyledGameCardContainer,
  CardInterior,
  CornerIndicator,
  CornerLetter,
  CornerSuit,
  ComingSoonRibbon,
  ComingSoonBadge,
} from './GameCard.styles'

export default function GameCard({
  compact = false,
  sx,
  children,
  comingSoon = false,
  ...rest
}) {
  const { t } = useTranslation()

  return (
    <StyledGameCardContainer
      compact={compact}
      sx={[{ height: compact ? 50 : '100%' }, sx]}
      {...rest}
    >
      {!compact ? (
        <CardInterior>
          <CornerIndicator position="top-left">
            <CornerLetter>B</CornerLetter>
            <CornerSuit>✦</CornerSuit>
          </CornerIndicator>
          <CornerIndicator position="top-right">
            <CornerLetter>B</CornerLetter>
            <CornerSuit>✦</CornerSuit>
          </CornerIndicator>
          {children}
          <CornerIndicator position="bottom-left">
            <CornerLetter>B</CornerLetter>
            <CornerSuit>✦</CornerSuit>
          </CornerIndicator>
          <CornerIndicator position="bottom-right">
            <CornerLetter>B</CornerLetter>
            <CornerSuit>✦</CornerSuit>
          </CornerIndicator>
        </CardInterior>
      ) : (
        children
      )}
      {comingSoon &&
        (compact ? (
          <ComingSoonBadge>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {t('comingSoon')}
            </Typography>
          </ComingSoonBadge>
        ) : (
          <ComingSoonRibbon>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, fontSize: '0.9rem' }}
            >
              {t('comingSoon')}
            </Typography>
          </ComingSoonRibbon>
        ))}
    </StyledGameCardContainer>
  )
}
