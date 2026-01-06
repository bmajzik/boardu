import { action } from '@storybook/addon-actions'

import ConfirmDialog from './ConfirmDialog'

const meta = {
  title: 'Components/ConfirmDialog',
  component: ConfirmDialog,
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
  args: {
    open: true,
    title: 'Confirm Action',
    message: 'Are you sure you want to proceed?',
    primaryButton: {
      label: 'Confirm',
      onClick: action('primary-clicked'),
    },
    secondaryButton: {
      label: 'Cancel',
      onClick: action('secondary-clicked'),
    },
    onClose: action('dialog-closed'),
  },
}

export default meta

export const Default = {}

export const WithoutSecondaryButton = {
  args: {
    secondaryButton: null,
  },
}

export const WithoutTitle = {
  args: {
    title: null,
  },
}
