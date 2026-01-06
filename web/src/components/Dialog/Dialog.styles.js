import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

export const DialogContent = styled(Box)(({ theme }) => ({
  backgroundColor: theme.palette.card.primary,
  color: theme.palette.text.primary,
  borderRadius: theme.shape.borderRadius * 3,
  boxShadow: theme.shadows[24],
  padding: theme.spacing(3),
  border: `2px solid ${theme.palette.border.primary}`,
  overflow: 'auto',
  minWidth: 280,
  maxWidth: 400,
  width: '100%',
}))
