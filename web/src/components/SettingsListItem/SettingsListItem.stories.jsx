import { action } from '@storybook/addon-actions'

import SettingsListItem from './SettingsListItem'

const meta = {
  title: 'Components/SettingsListItem',
  component: SettingsListItem,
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
    label: 'Language',
    onClick: action('onClick'),
  },
}

export const ThemeItem = {
  args: {
    label: 'Theme',
    onClick: action('onClick'),
  },
}

export const ContactItem = {
  args: {
    label: 'Contact',
    onClick: action('onClick'),
  },
}
