import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

export const StyledGameCardContainer = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'compact',
})(({ theme, compact }) => ({
  position: 'relative',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.card.primary,
  border: `2px solid ${theme.palette.border.primary}`,
  padding: theme.spacing(2),
  boxShadow: theme.shadows[7],
  overflow: 'hidden',
  display: 'flex',
  alignItems: 'center',
  justifyContent: compact ? 'flex-start' : 'center',
  transition: 'height .2s ease',
}))

// Card interior decorative layer (only for non-compact cards)
export const CardInterior = styled(Box)(() => ({
  position: 'relative',
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1,
}))

// Playing card corner indicator (like "A♥" on cards)
export const CornerIndicator = styled(Box)(({ theme, position }) => {
  const positions = {
    'top-left': { top: 16, left: 16 },
    'top-right': { top: 16, right: 16 },
    'bottom-left': { bottom: 16, left: 16, transform: 'rotate(180deg)' },
    'bottom-right': { bottom: 16, right: 16, transform: 'rotate(180deg)' },
  }

  return {
    position: 'absolute',
    ...positions[position],
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    pointerEvents: 'none',
    userSelect: 'none',
    color: theme.palette.text.primary,
    opacity: 0.8,
  }
})

// Letter "B" in corner
export const CornerLetter = styled('span')(({ theme }) => ({
  fontSize: '1.5rem',
  fontWeight: 700,
  lineHeight: 1,
  fontFamily: theme.typography.fontFamily,
}))

// Suit symbol in corner ("u" letter)
export const CornerSuit = styled('span')(({ theme }) => ({
  fontSize: '1.5rem',
  lineHeight: 1,
  fontWeight: 700,
  color: theme.palette.primary.main,
}))

export const ComingSoonRibbon = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: '30px',
  right: '-40px',
  width: '200px',
  textAlign: 'center',
  transform: 'rotate(45deg)',
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  paddingTop: theme.spacing(0.5),
  paddingBottom: theme.spacing(0.5),
  paddingLeft: theme.spacing(2),
  paddingRight: theme.spacing(2),
  boxShadow: theme.shadows[3],
  zIndex: 10,
  fontWeight: 600,
  pointerEvents: 'none',
}))

export const ComingSoonBadge = styled(Box)(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(2),
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  paddingTop: theme.spacing(0.5),
  paddingBottom: theme.spacing(0.5),
  paddingLeft: theme.spacing(1.5),
  paddingRight: theme.spacing(1.5),
  borderRadius: theme.shape.borderRadius,
  fontSize: '0.75rem',
  fontWeight: 600,
  pointerEvents: 'none',
}))
