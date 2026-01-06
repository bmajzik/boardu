import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

/**
 * STYLED COMPONENTS
 * =================
 * Styled components for components with 6+ CSS properties
 */

export const CountdownContainer = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  marginBottom: theme.spacing(3),
  minHeight: 80,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  textAlign: 'center',
}))
