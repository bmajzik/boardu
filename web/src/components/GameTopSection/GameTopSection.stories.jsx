import { Box } from '@mui/material'

import GameTopSection from './GameTopSection'

const meta = {
  component: GameTopSection,
  decorators: [
    (Story, context) => {
      // Sync background with theme
      const mode = context.globals.theme || 'light'
      if (context.parameters?.backgrounds) {
        context.parameters.backgrounds.default = mode
      }
      return (
        <Box
          sx={{
            '& > div:first-of-type': {
              width: '100%',
              justifyContent: 'center !important',
              gap: '200px !important',
            },
          }}
        >
          <Story />
        </Box>
      )
    },
  ],
}

export default meta

export const Primary = {}
