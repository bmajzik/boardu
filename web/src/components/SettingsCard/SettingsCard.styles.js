import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

/**
 * STYLED COMPONENTS
 * =================
 * Styled components for components with 6+ CSS properties
 */

export const BlurLayer = styled(Box)({
  position: 'absolute',
  inset: 0,
  backgroundColor: 'rgba(255,255,255,0.08)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  pointerEvents: 'none',
  zIndex: 0,
  transition: 'opacity 0.3s ease',
})

export const BottomSheet = styled(Box)(({ theme }) => ({
  position: 'fixed',
  left: 0,
  right: 0,
  bottom: 0,
  width: '100%',
  maxWidth: '100%',
  height: '400px',
  backgroundColor: theme.palette.card.primary,
  color: theme.palette.text.primary,
  border: `2px solid ${theme.palette.border.primary}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: theme.spacing(3),
  gap: theme.spacing(2),
  borderTopLeftRadius: 30,
  borderTopRightRadius: 30,
  overflow: 'hidden',
  transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
}))
