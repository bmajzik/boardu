import { action } from '@storybook/addon-actions'

import JoinGameDialog from './JoinGameDialog'

const meta = {
  title: 'Components/JoinGameDialog',
  component: JoinGameDialog,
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
    open: true,
    onClose: action('onClose'),
  },
}
