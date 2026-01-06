import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

/**
 * STYLED COMPONENTS
 * =================
 * Styled components for components with 6+ CSS properties
 */

export const TopBlurOverlay = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: '30px',
  background: `linear-gradient(to bottom, ${theme.palette.background.default} 0%, transparent 100%)`,
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  pointerEvents: 'none',
  zIndex: 1,
  transition: 'opacity 0.3s ease',
}))

export const BottomBlurOverlay = styled(Box)(({ theme }) => ({
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  height: '30px',
  background: `linear-gradient(to top, ${theme.palette.background.default} 0%, transparent 100%)`,
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  pointerEvents: 'none',
  zIndex: 1,
  transition: 'opacity 0.3s ease',
}))
