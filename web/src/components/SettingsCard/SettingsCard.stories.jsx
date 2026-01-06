import { Box } from '@mui/material'
import { action } from '@storybook/addon-actions'

import SettingsCard from './SettingsCard'

const meta = {
  title: 'Components/SettingsCard',
  component: SettingsCard,
  decorators: [
    (Story, context) => {
      // Sync background with theme
      const mode = context.globals.theme || 'light'
      if (context.parameters?.backgrounds) {
        context.parameters.backgrounds.default = mode
      }
      return <Story />
    },
    (Story) => (
      <Box sx={{ p: 2, height: '100vh', position: 'relative' }}>
        <Story />
      </Box>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
  },
  args: {
    open: true,
    onClose: action('onClose'),
  },
}

export default meta

export const Default = {}

export const Closed = {
  args: {
    open: false,
  },
}

export const Mobile = {
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
}
