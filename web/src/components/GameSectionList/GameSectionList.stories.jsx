import { action } from '@storybook/addon-actions'

import GameSectionList from './GameSectionList'

const meta = {
  title: 'Components/GameSectionList',
  component: GameSectionList,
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
      <div style={{ padding: '20px', width: '326px', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

const mockItems = [
  { id: 'impostor', title: 'Impostor', comingSoon: false },
  { id: 'werewolf', title: 'Werewolf', comingSoon: true },
  { id: 'mafia', title: 'Mafia', comingSoon: true },
]

export const Default = {
  args: {
    items: mockItems,
    onOpenGame: action('onOpenGame'),
    disabled: false,
  },
}

export const Disabled = {
  args: {
    items: mockItems,
    onOpenGame: action('onOpenGame'),
    disabled: true,
  },
}

export const SingleItem = {
  args: {
    items: [{ id: 'impostor', title: 'Impostor', comingSoon: false }],
    onOpenGame: action('onOpenGame'),
  },
}
