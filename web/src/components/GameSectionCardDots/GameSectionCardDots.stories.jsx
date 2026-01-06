import { action } from '@storybook/addon-actions'

import GameSectionCardDots from './GameSectionCardDots'

const meta = {
  title: 'Components/GameSectionCardDots',
  component: GameSectionCardDots,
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
      <div style={{ padding: '40px' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const ThreeDots = {
  args: {
    count: 3,
    active: 0,
    onSelect: action('onSelect'),
  },
}

export const FiveDots = {
  args: {
    count: 5,
    active: 2,
    onSelect: action('onSelect'),
  },
}

export const LastActive = {
  args: {
    count: 4,
    active: 3,
    onSelect: action('onSelect'),
  },
}

export const CustomSize = {
  args: {
    count: 3,
    active: 1,
    size: 12,
    spacing: 12,
    onSelect: action('onSelect'),
  },
}
