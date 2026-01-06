import { action } from '@storybook/addon-actions'

import GameBottomSection from './GameBottomSection'

const meta = {
  title: 'Components/GameBottomSection',
  component: GameBottomSection,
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
      <div
        style={{
          padding: '20px',
          maxWidth: '600px',
          margin: '0 auto',
          minHeight: '400px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Story />
      </div>
    ),
  ],
}

export default meta

export const StartGame = {
  args: {
    onStart: action('onStart'),
    startLabel: 'Start Game',
    infoText: 'Minimum 3 players required to start',
    disabled: false,
    loading: false,
  },
}

export const JoinGame = {
  args: {
    onStart: action('onStart'),
    startLabel: 'Join',
    disabled: false,
    loading: false,
  },
}

export const Disabled = {
  args: {
    onStart: action('onStart'),
    startLabel: 'Start Game',
    infoText: 'Not enough players',
    disabled: true,
    loading: false,
  },
}

export const Loading = {
  args: {
    onStart: action('onStart'),
    startLabel: 'Start Game',
    disabled: false,
    loading: true,
  },
}
