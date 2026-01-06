import { Badge } from '@mui/material'
import { styled } from '@mui/material/styles'

import GameCard from 'src/components/GameCard'

/**
 * STYLED COMPONENTS
 * =================
 * Styled components for components with 6+ CSS properties
 */

export const AnimatedBadge = styled(Badge)(({ index }) => ({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  animation: 'fadeIn 0.25s ease-out forwards',
  animationDelay: `${index * 0.04}s`,
  opacity: 0,
  '@keyframes fadeIn': {
    to: {
      opacity: 1,
    },
  },
  '& .MuiBadge-badge': {
    right: 24,
    top: '50%',
    transform: 'translateY(-50%)',
  },
}))

export const VotableGameCard = styled(GameCard)(
  ({ isClickable, isSelected, hasSubmittedVote, theme }) => ({
    cursor: isClickable ? 'pointer' : 'default',
    width: '100%',
    borderWidth: 2,
    borderStyle: 'solid',
    borderColor: isSelected
      ? theme.palette.primary.main
      : theme.palette.border.primary,
    backgroundColor: isSelected
      ? theme.palette.action.selected
      : theme.palette.card.primary,
    transition: 'all 0.2s ease',
    opacity: hasSubmittedVote && !isSelected ? 0.7 : 1,
    height: 'auto',
    display: 'flex',
    alignItems: 'center',
  })
)
