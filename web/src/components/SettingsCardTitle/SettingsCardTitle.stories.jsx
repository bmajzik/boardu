import { action } from '@storybook/addon-actions'

import SettingsCardTitle from './SettingsCardTitle'

const meta = {
  title: 'Components/SettingsCardTitle',
  component: SettingsCardTitle,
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
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const Default = {
  args: {
    title: 'Settings',
    showBack: false,
  },
}

export const WithBackButton = {
  args: {
    title: 'Language',
    showBack: true,
    goBack: action('goBack'),
  },
}
