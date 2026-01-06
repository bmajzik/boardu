import { action } from '@storybook/addon-actions'

import GameSessionLobby from './GameSessionLobby'

const meta = {
  title: 'Components/GameSessionLobby',
  component: GameSessionLobby,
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
      <div style={{ padding: '20px', minHeight: '600px' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const AsHost = {
  args: {
    title: 'Impostor',
    payload: 'https://boardu.app/impostor?s=ABC123',
    sessionId: 'ABC123',
    numberOfPlayers: 4,
    isHost: true,
    onStartGame: action('onStartGame'),
    startingGame: false,
  },
}

export const AsPlayer = {
  args: {
    title: 'Impostor',
    payload: 'https://boardu.app/impostor?s=ABC123',
    sessionId: 'ABC123',
    numberOfPlayers: 3,
    isHost: false,
    onStartGame: action('onStartGame'),
    startingGame: false,
  },
}

export const NotEnoughPlayers = {
  args: {
    title: 'Impostor',
    payload: 'https://boardu.app/impostor?s=ABC123',
    sessionId: 'ABC123',
    numberOfPlayers: 2,
    isHost: true,
    onStartGame: action('onStartGame'),
    startingGame: false,
  },
}

export const Starting = {
  args: {
    title: 'Impostor',
    payload: 'https://boardu.app/impostor?s=ABC123',
    sessionId: 'ABC123',
    numberOfPlayers: 4,
    isHost: true,
    onStartGame: action('onStartGame'),
    startingGame: true,
  },
}
