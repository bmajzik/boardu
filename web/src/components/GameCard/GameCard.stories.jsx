import { Typography } from '@mui/material'

import GameCard from './GameCard'

const meta = {
  title: 'Components/GameCard',
  component: GameCard,
  decorators: [
    (Story, context) => {
      // Sync background with theme
      const mode = context.globals.theme || 'light'
      if (context.parameters?.backgrounds) {
        context.parameters.backgrounds.default = mode
      }
      return <Story />
    },
  ],
}

export default meta

export const Default = {
  args: {
    sx: { width: '294px', height: '500px' },
    children: (
      <Typography variant="h2" sx={{ textAlign: 'center' }}>
        Impostor
      </Typography>
    ),
  },
}

export const Compact = {
  args: {
    compact: true,
    sx: { width: '326px', height: '50px' },
    children: (
      <Typography variant="body1" sx={{ fontWeight: 600 }}>
        Impostor
      </Typography>
    ),
  },
}

export const ComingSoon = {
  args: {
    comingSoon: true,
    sx: { width: '294px', height: '500px' },
    children: (
      <Typography variant="h2" sx={{ textAlign: 'center' }}>
        New Game
      </Typography>
    ),
  },
}

export const ComingSoonCompact = {
  args: {
    compact: true,
    comingSoon: true,
    sx: { width: '326px', height: '50px' },
    children: (
      <Typography variant="body1" sx={{ fontWeight: 600 }}>
        New Game
      </Typography>
    ),
  },
}
