import { action } from '@storybook/addon-actions'

import WelcomeDialog from './WelcomeDialog'

const meta = {
  title: 'Components/WelcomeDialog',
  component: WelcomeDialog,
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
