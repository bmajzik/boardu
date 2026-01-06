import { action } from '@storybook/addon-actions'

import SettingsList from './SettingsList'

const meta = {
  title: 'Components/SettingsList',
  component: SettingsList,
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

const mockT = (key) => {
  const translations = {
    settingsLanguage: 'Language',
    settingsTheme: 'Theme',
    settingsContact: 'Contact',
  }
  return translations[key] || key
}

export const Default = {
  args: {
    t: mockT,
    onOpenLanguage: action('onOpenLanguage'),
    onOpenTheme: action('onOpenTheme'),
    onOpenContact: action('onOpenContact'),
  },
}
